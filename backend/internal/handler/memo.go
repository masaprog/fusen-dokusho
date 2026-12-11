package handler

import (
	"log"
	"net/http"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/gin-gonic/gin"

	"github.com/masaprog/fusen-dokusho/backend/internal/database"
)

// --- 1. 型定義（struct） ---

// ふせんの最大文字数
const memoMaxLength = 1000

// ふせんのレスポンス
type MemoResponse struct {
	ID        int       `json:"id"`
	Content   string    `json:"content"`
	CreatedAt time.Time `json:"createdAt"`
}

// ふせんの追加リクエスト
type MemoRequest struct {
	Content string `json:"content"`
}

// --- 2. 共通の関数 ---

// 「ログイン中のユーザー」と「URL の本のID」を取り出し、自分の本か確認する
// 問題があればレスポンスを返して false を返す（3つのハンドラで共通の処理）
func requireOwnBook(c *gin.Context) (userID, bookID int, ok bool) {
	userID, ok = currentUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "認証が必要です"})
		return 0, 0, false
	}

	bookID, ok = parseIDParam(c, "id")
	if !ok {
		c.JSON(http.StatusBadRequest, gin.H{"error": "本のIDが正しくありません"})
		return 0, 0, false
	}

	// book.go で作った関数を使い回す
	exists, err := bookBelongsToUser(database.GetDB(), bookID, userID)
	if err != nil {
		log.Printf("本の存在確認エラー (BookID=%d): %v", bookID, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "サーバーエラーが発生しました"})
		return 0, 0, false
	}
	if !exists {
		// 本がない場合も、他人の本の場合も、同じ 404 を返す
		c.JSON(http.StatusNotFound, gin.H{"error": "本が見つかりません"})
		return 0, 0, false
	}

	return userID, bookID, true
}

// --- 3. ハンドラ定義 ---

// 本のふせんの一覧を取得する関数（GET /api/books/:id/memos）
func GetMemosHandler(c *gin.Context) {
	_, bookID, ok := requireOwnBook(c)
	if !ok {
		return
	}

	// 画面設計書のとおり、新しい順に並べる
	db := database.GetDB()
	rows, err := db.Query(
		"SELECT id, content, created_at FROM memos WHERE book_records_id = ? ORDER BY created_at DESC, id DESC",
		bookID,
	)
	if err != nil {
		log.Printf("ふせん一覧取得エラー (BookID=%d): %v", bookID, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "サーバーエラーが発生しました"})
		return
	}
	defer rows.Close()

	memos := []MemoResponse{}
	for rows.Next() {
		var m MemoResponse
		if err := rows.Scan(&m.ID, &m.Content, &m.CreatedAt); err != nil {
			log.Printf("ふせんのデータ読み取りエラー: %v", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "サーバーエラーが発生しました"})
			return
		}
		memos = append(memos, m)
	}

	if err := rows.Err(); err != nil {
		log.Printf("ふせん一覧の読み取り中のエラー: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "サーバーエラーが発生しました"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"memos": memos})
}

// ふせんを追加する関数（POST /api/books/:id/memos）
func CreateMemoHandler(c *gin.Context) {
	_, bookID, ok := requireOwnBook(c)
	if !ok {
		return
	}

	var req MemoRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		log.Printf("ふせんのリクエストのバインドエラー: %v", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "入力内容が正しくありません"})
		return
	}

	// 前後の空白を取り除いてから、空でないか・長すぎないかを確認する
	req.Content = strings.TrimSpace(req.Content)
	if req.Content == "" {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ふせんの内容を入力してください"})
		return
	}
	if utf8.RuneCountInString(req.Content) > memoMaxLength {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ふせんは1000文字以内で入力してください"})
		return
	}

	db := database.GetDB()
	result, err := db.Exec(
		"INSERT INTO memos (book_records_id, content) VALUES (?, ?)",
		bookID, req.Content,
	)
	if err != nil {
		log.Printf("ふせんの追加エラー (BookID=%d): %v", bookID, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "サーバーエラーが発生しました"})
		return
	}

	memoID, err := result.LastInsertId()
	if err != nil {
		log.Printf("追加したふせんのID取得エラー: %v", err)
	}

	c.JSON(http.StatusCreated, gin.H{"message": "ふせんを追加しました", "id": memoID})
}

// ふせんを削除する関数（DELETE /api/books/:id/memos/:memoId）
func DeleteMemoHandler(c *gin.Context) {
	userID, ok := currentUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "認証が必要です"})
		return
	}

	bookID, ok := parseIDParam(c, "id")
	if !ok {
		c.JSON(http.StatusBadRequest, gin.H{"error": "本のIDが正しくありません"})
		return
	}
	memoID, ok := parseIDParam(c, "memoId")
	if !ok {
		c.JSON(http.StatusBadRequest, gin.H{"error": "ふせんのIDが正しくありません"})
		return
	}

	// memos と book_records を JOIN して、
	// 「ふせんのIDが一致」「その本のふせん」「本の持ち主が自分」の3つを満たすものだけを削除する
	// （1回の SQL で、他人のふせんを消せないようにしている）
	db := database.GetDB()
	result, err := db.Exec(
		`DELETE m FROM memos m
		 INNER JOIN book_records b ON b.id = m.book_records_id
		 WHERE m.id = ? AND m.book_records_id = ? AND b.user_id = ?`,
		memoID, bookID, userID,
	)
	if err != nil {
		log.Printf("ふせんの削除エラー (MemoID=%d): %v", memoID, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "サーバーエラーが発生しました"})
		return
	}

	affected, err := result.RowsAffected()
	if err != nil {
		log.Printf("削除件数の取得エラー: %v", err)
	}
	if affected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "ふせんが見つかりません"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "ふせんを削除しました"})
}
