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

// 読書ステータスとして使える値（book_records テーブルの status 列と同じ値）
var validStatuses = map[string]bool{
	"want_to_read": true, // 読みたい
	"reading":      true, // 読書中
	"finished":     true, // 読了
}

// 本の情報のレスポンス
// ポインタ型（*string、*int）は「値がないこと（NULL）」を表せる
// JSON にすると、値がないときは null になる
type BookResponse struct {
	ID        int       `json:"id"`
	Title     string    `json:"title"`
	Author    *string   `json:"author"`
	Status    string    `json:"status"`
	Rating    *int      `json:"rating"`
	GenreID   *int      `json:"genreId"`
	GenreName *string   `json:"genreName"`
	CreatedAt time.Time `json:"createdAt"`
	UpdatedAt time.Time `json:"updatedAt"`
}

// 本の登録リクエスト
// title の必須チェックは、わかりやすい日本語のエラーを返すために自分で行う
type BookCreateRequest struct {
	Title   string `json:"title"`
	Author  string `json:"author"`
	Status  string `json:"status"`
	GenreID *int   `json:"genreId"` // 未選択のときは null が送られてくる
}

// --- 2. 入力チェック ---

// 本の入力内容をチェックし、項目ごとのエラーメッセージを返す
// エラーがなければ空の map を返す
// （本の編集でも使い回せるように、関数として分けておく）
func validateBookRequest(req *BookCreateRequest) map[string]string {
	errs := map[string]string{}

	// 前後の空白を取り除く（スペースだけのタイトルを防ぐ）
	req.Title = strings.TrimSpace(req.Title)
	req.Author = strings.TrimSpace(req.Author)

	if req.Title == "" {
		errs["title"] = "タイトルを入力してください"
	} else if utf8.RuneCountInString(req.Title) > 255 {
		errs["title"] = "タイトルは255文字以内で入力してください"
	}

	if utf8.RuneCountInString(req.Author) > 255 {
		errs["author"] = "著者名は255文字以内で入力してください"
	}

	// ステータスが空なら、初期値の「読みたい」にする
	if req.Status == "" {
		req.Status = "want_to_read"
	} else if !validStatuses[req.Status] {
		errs["status"] = "ステータスの値が正しくありません"
	}

	return errs
}

// --- 3. ハンドラ定義 ---

// 本を登録する関数（POST /api/books）
func CreateBookHandler(c *gin.Context) {
	userID, ok := currentUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "認証が必要です"})
		return
	}

	var req BookCreateRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		log.Printf("本の登録リクエストのバインドエラー: %v", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "入力内容が正しくありません"})
		return
	}

	// 入力チェック
	fieldErrors := validateBookRequest(&req)

	// ジャンルが選ばれている場合は、存在するジャンルか確認する
	db := database.GetDB()
	if req.GenreID != nil {
		var count int
		if err := db.QueryRow("SELECT COUNT(*) FROM genres WHERE id = ?", *req.GenreID).Scan(&count); err != nil {
			log.Printf("ジャンル確認エラー: %v", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "サーバーエラーが発生しました"})
			return
		}
		if count == 0 {
			fieldErrors["genreId"] = "選択したジャンルが見つかりません"
		}
	}

	// エラーがあれば、項目ごとのエラーをまとめて返す（画面で入力欄の下に表示するため）
	if len(fieldErrors) > 0 {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":  "入力内容を確認してください",
			"fields": fieldErrors,
		})
		return
	}

	// 著者が空なら、DB には NULL を保存する
	var author any
	if req.Author != "" {
		author = req.Author
	}

	// user_id には「ログイン中のユーザー」を入れる
	// （リクエストの中身からは受け取らない ＝ 他人の本として登録できないようにする）
	result, err := db.Exec(
		"INSERT INTO book_records (user_id, title, author, status, genre_id) VALUES (?, ?, ?, ?, ?)",
		userID, req.Title, author, req.Status, req.GenreID,
	)
	if err != nil {
		log.Printf("本の登録エラー (UserID=%d): %v", userID, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "サーバーエラーが発生しました"})
		return
	}

	// 登録した本のIDを取得する
	bookID, err := result.LastInsertId()
	if err != nil {
		log.Printf("登録した本のID取得エラー: %v", err)
	}

	// 201 Created は「新しく作成しました」という意味のステータスコード
	c.JSON(http.StatusCreated, gin.H{
		"message": "登録しました",
		"id":      bookID,
	})
}

// ログイン中のユーザーの本の一覧を取得する関数（GET /api/books）
func GetBooksHandler(c *gin.Context) {
	userID, ok := currentUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "認証が必要です"})
		return
	}

	// WHERE b.user_id = ? で、自分の本だけを取得する（他人の本は絶対に返さない）
	// LEFT JOIN で、ジャンルが未設定（NULL）の本も一覧に含める
	query := `
		SELECT b.id, b.title, b.author, b.status, b.rating,
		       b.genre_id, g.name, b.created_at, b.updated_at
		FROM book_records b
		LEFT JOIN genres g ON g.id = b.genre_id
		WHERE b.user_id = ?
		ORDER BY b.updated_at DESC, b.id DESC
	`

	db := database.GetDB()
	rows, err := db.Query(query, userID)
	if err != nil {
		log.Printf("本の一覧取得エラー (UserID=%d): %v", userID, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "サーバーエラーが発生しました"})
		return
	}
	defer rows.Close() // 使い終わったら必ず閉じる

	// 本が0冊のときに JSON が null ではなく [] になるよう、空のスライスで初期化する
	books := []BookResponse{}
	for rows.Next() {
		var b BookResponse
		err := rows.Scan(
			&b.ID, &b.Title, &b.Author, &b.Status, &b.Rating,
			&b.GenreID, &b.GenreName, &b.CreatedAt, &b.UpdatedAt,
		)
		if err != nil {
			log.Printf("本のデータ読み取りエラー: %v", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "サーバーエラーが発生しました"})
			return
		}
		books = append(books, b)
	}

	// ループの途中で起きたエラーも確認する
	if err := rows.Err(); err != nil {
		log.Printf("本の一覧の読み取り中のエラー: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "サーバーエラーが発生しました"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"books": books})
}
