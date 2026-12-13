package handler

import (
	"database/sql"
	"errors"
	"log"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/golang-jwt/jwt/v5"
	"golang.org/x/crypto/bcrypt"

	"github.com/masaprog/fusen-dokusho/backend/internal/database"
)

// --- 1. 型定義（struct） ---

// メンバー管理の一覧の1ページあたりの人数
const membersPerPage = 20

// 管理者TOPに表示する集計のレスポンス
type AdminStatsResponse struct {
	MemberCount int `json:"memberCount"` // 一般ユーザーの人数（管理者は数えない）
	BookCount   int `json:"bookCount"`   // 登録された本の冊数
	MemoCount   int `json:"memoCount"`   // 登録されたふせんの枚数
}

// メンバー一覧の1人分のレスポンス
type AdminMemberResponse struct {
	ID        int       `json:"id"`
	Name      string    `json:"name"`
	Email     string    `json:"email"`
	IsAdmin   bool      `json:"isAdmin"`
	BookCount int       `json:"bookCount"` // そのメンバーが登録した本の冊数
	CreatedAt time.Time `json:"createdAt"`
}

// --- 2. 共通の関数 ---

// サーバー側のエラーをログに残して、500 を返す
// （同じ2行を何度も書かないようにするための関数）
func respondServerError(c *gin.Context, message string, err error) {
	log.Printf("%s: %v", message, err)
	c.JSON(http.StatusInternalServerError, gin.H{"error": "サーバーエラーが発生しました"})
}

// JWT を作って、Cookie に保存する
// （auth.go の LoginHandler の中にある処理と同じもの。関数に分けて使い回せるようにした）
func issueAuthCookie(c *gin.Context, user userForAuth) error {
	expirationTime := time.Now().Add(1 * time.Hour) // 有効期限: 1時間
	claims := &JWTCustomClaims{
		UserID:  user.ID,
		Name:    user.Name,
		Email:   user.Email,
		IsAdmin: user.IsAdmin,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(expirationTime),
			IssuedAt:  jwt.NewNumericDate(time.Now()),
		},
	}
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)

	tokenString, err := token.SignedString(JWTSecret)
	if err != nil {
		return err
	}

	c.SetCookie(AuthTokenCookieName, tokenString, 3600, "/", Domain, IsSecure, true)
	return nil
}

// --- 3. ハンドラ定義 ---

// 管理者ログインを行う関数（POST /api/auth/admin/login）
// 一般ユーザーのログインと違い、管理者でなければ Cookie を発行しない
func AdminLoginHandler(c *gin.Context) {
	var req LoginRequest // auth.go で定義した型を使い回す
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "メールアドレスまたはパスワードが正しくありません"})
		return
	}

	db := database.GetDB()
	var user userForAuth // auth.go で定義した型を使い回す
	err := db.QueryRow(
		"SELECT id, name, email, password, is_admin FROM users WHERE email = ?",
		req.Email,
	).Scan(&user.ID, &user.Name, &user.Email, &user.Password, &user.IsAdmin)
	if err != nil {
		if !errors.Is(err, sql.ErrNoRows) {
			log.Printf("管理者ログインのユーザー検索エラー: %v", err)
		}
		c.JSON(http.StatusUnauthorized, gin.H{"error": "メールアドレスまたはパスワードが違います"})
		return
	}

	// パスワードを確認する
	if err := bcrypt.CompareHashAndPassword([]byte(user.Password), []byte(req.Password)); err != nil {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "メールアドレスまたはパスワードが違います"})
		return
	}

	// パスワードが正しくても、管理者でなければログインさせない
	// （パスワードの確認の「後」にチェックするので、パスワードを知らない人には
	//   「このアドレスが管理者かどうか」がわからない）
	if !user.IsAdmin {
		c.JSON(http.StatusForbidden, gin.H{"error": "管理者権限がありません"})
		return
	}

	if err := issueAuthCookie(c, user); err != nil {
		respondServerError(c, "管理者ログインのJWT署名エラー", err)
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "ログイン成功", "isAdmin": true})
}

// 管理者TOPの集計を取得する関数（GET /api/admin/stats）
func GetAdminStatsHandler(c *gin.Context) {
	db := database.GetDB()
	var stats AdminStatsResponse

	// 3つの数を、1回の SQL でまとめて数える（サブクエリ）
	err := db.QueryRow(`
		SELECT
			(SELECT COUNT(*) FROM users WHERE is_admin = FALSE),
			(SELECT COUNT(*) FROM book_records),
			(SELECT COUNT(*) FROM memos)
	`).Scan(&stats.MemberCount, &stats.BookCount, &stats.MemoCount)
	if err != nil {
		respondServerError(c, "管理者TOPの集計エラー", err)
		return
	}

	c.JSON(http.StatusOK, gin.H{"stats": stats})
}

// メンバーの一覧を取得する関数（GET /api/admin/members?keyword=...&page=...）
func GetAdminMembersHandler(c *gin.Context) {
	// --- 検索条件（ユーザー名・メールアドレス） ---
	where := ""
	args := []any{}
	keyword := strings.TrimSpace(c.Query("keyword"))
	if keyword != "" {
		like := "%" + escapeLike(keyword) + "%" // book.go の関数を使い回す
		where = " WHERE (u.name LIKE ? OR u.email LIKE ?)"
		args = append(args, like, like)
	}

	// --- ページ送り ---
	page, err := strconv.Atoi(c.DefaultQuery("page", "1"))
	if err != nil || page < 1 {
		page = 1
	}

	db := database.GetDB()
	var totalItems int
	if err := db.QueryRow("SELECT COUNT(*) FROM users u"+where, args...).Scan(&totalItems); err != nil {
		respondServerError(c, "メンバー数の取得エラー", err)
		return
	}
	totalPages := (totalItems + membersPerPage - 1) / membersPerPage
	if totalPages > 0 && page > totalPages {
		page = totalPages
	}
	offset := (page - 1) * membersPerPage

	// LEFT JOIN + GROUP BY で、メンバーごとの本の冊数も数える
	// （本が0冊のメンバーも一覧に出すため、LEFT JOIN にする）
	query := `
		SELECT u.id, u.name, u.email, u.is_admin, u.created_at, COUNT(b.id)
		FROM users u
		LEFT JOIN book_records b ON b.user_id = u.id` + where + `
		GROUP BY u.id, u.name, u.email, u.is_admin, u.created_at
		ORDER BY u.id
		LIMIT ? OFFSET ?`
	queryArgs := append(args, membersPerPage, offset)

	rows, err := db.Query(query, queryArgs...)
	if err != nil {
		respondServerError(c, "メンバー一覧の取得エラー", err)
		return
	}
	defer rows.Close()

	members := []AdminMemberResponse{}
	for rows.Next() {
		var m AdminMemberResponse
		if err := rows.Scan(&m.ID, &m.Name, &m.Email, &m.IsAdmin, &m.CreatedAt, &m.BookCount); err != nil {
			respondServerError(c, "メンバーのデータ読み取りエラー", err)
			return
		}
		members = append(members, m)
	}
	if err := rows.Err(); err != nil {
		respondServerError(c, "メンバー一覧の読み取り中のエラー", err)
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"members": members,
		"pagination": gin.H{
			"currentPage": page,
			"perPage":     membersPerPage,
			"totalItems":  totalItems,
			"totalPages":  totalPages,
		},
	})
}

// メンバーを削除する関数（DELETE /api/admin/members/:id）
// そのメンバーの本とふせんも、一緒に削除する
func DeleteAdminMemberHandler(c *gin.Context) {
	adminID, ok := currentUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "認証が必要です"})
		return
	}

	memberID, ok := parseIDParam(c, "id")
	if !ok {
		c.JSON(http.StatusBadRequest, gin.H{"error": "メンバーのIDが正しくありません"})
		return
	}

	// 画面設計書：管理者アカウント自身は削除できない
	if memberID == adminID {
		c.JSON(http.StatusBadRequest, gin.H{"error": "自分のアカウントは削除できません"})
		return
	}

	db := database.GetDB()

	// トランザクション：「ふせん → 本 → ユーザー」の削除を、ひとまとまりの処理にする
	// 途中で失敗したら、全部なかったことにする（本だけ消えてユーザーが残る、などを防ぐ）
	tx, err := db.Begin()
	if err != nil {
		respondServerError(c, "トランザクション開始エラー", err)
		return
	}
	// Commit する前に return したら、自動で取り消す（Commit のあとは何もしない）
	defer tx.Rollback()

	// 削除するメンバーを確認する
	// FOR UPDATE：確認してから削除するまでの間に、ほかの処理がこの行を変えないようにロックする
	var isAdmin bool
	err = tx.QueryRow("SELECT is_admin FROM users WHERE id = ? FOR UPDATE", memberID).Scan(&isAdmin)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			c.JSON(http.StatusNotFound, gin.H{"error": "メンバーが見つかりません"})
			return
		}
		respondServerError(c, "削除するメンバーの確認エラー", err)
		return
	}
	if isAdmin {
		c.JSON(http.StatusBadRequest, gin.H{"error": "管理者アカウントは削除できません"})
		return
	}

	// ① そのメンバーの本についている、ふせんを削除する
	if _, err := tx.Exec(
		`DELETE m FROM memos m
		 INNER JOIN book_records b ON b.id = m.book_records_id
		 WHERE b.user_id = ?`, memberID,
	); err != nil {
		respondServerError(c, "メンバーのふせん削除エラー", err)
		return
	}

	// ② そのメンバーの本を削除する
	if _, err := tx.Exec("DELETE FROM book_records WHERE user_id = ?", memberID); err != nil {
		respondServerError(c, "メンバーの本の削除エラー", err)
		return
	}

	// ③ メンバーを削除する
	if _, err := tx.Exec("DELETE FROM users WHERE id = ?", memberID); err != nil {
		respondServerError(c, "メンバーの削除エラー", err)
		return
	}

	// ここまで全部成功したら、確定する
	if err := tx.Commit(); err != nil {
		respondServerError(c, "メンバー削除の確定エラー", err)
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "削除しました"})
}
