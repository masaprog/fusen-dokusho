package handler

import (
	"database/sql"
	"errors"
	"log"
	"net/http"
	"strconv"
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

// 本の登録・編集リクエスト（登録と編集で同じ形を使う）
// title の必須チェックは、わかりやすい日本語のエラーを返すために自分で行う
type BookRequest struct {
	Title   string `json:"title"`
	Author  string `json:"author"`
	Status  string `json:"status"`
	GenreID *int   `json:"genreId"` // 未選択のときは null
	Rating  *int   `json:"rating"`  // 未評価のときは null
}

// 本の一覧の1ページあたりの冊数
const booksPerPage = 10

// LIKE 検索で特別な意味を持つ記号（% は「何文字でも」、_ は「1文字」）を、
// ふつうの文字として検索できるようにする（例：「100%」で検索したいとき）
var likeEscaper = strings.NewReplacer(`\`, `\\`, `%`, `\%`, `_`, `\_`)

func escapeLike(s string) string {
	return likeEscaper.Replace(s)
}

// 本の情報を取得するときの共通の SELECT 文（一覧と詳細で使い回す）
// LEFT JOIN で、ジャンルが未設定（NULL）の本も取得できるようにする
const bookSelectQuery = `
	SELECT b.id, b.title, b.author, b.status, b.rating,
	       b.genre_id, g.name, b.created_at, b.updated_at
	FROM book_records b
	LEFT JOIN genres g ON g.id = b.genre_id
`

// --- 2. 共通の関数 ---

// 1行分の本のデータを BookResponse に読み込む
// *sql.Row（1件）と *sql.Rows（複数件）のどちらでも使えるように、
// 「Scan メソッドを持っているもの」を受け取る（インターフェース）
func scanBook(s interface{ Scan(dest ...any) error }) (BookResponse, error) {
	var b BookResponse
	err := s.Scan(
		&b.ID, &b.Title, &b.Author, &b.Status, &b.Rating,
		&b.GenreID, &b.GenreName, &b.CreatedAt, &b.UpdatedAt,
	)
	return b, err
}

// URL の :id を数値として取り出す（/api/books/abc のような不正な値は false）
func parseBookID(c *gin.Context) (int, bool) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil || id <= 0 {
		return 0, false
	}
	return id, true
}

// 空文字なら nil（DB では NULL）、それ以外はそのままの値を返す
func nullIfEmpty(s string) any {
	if s == "" {
		return nil
	}
	return s
}

// 本の入力内容をチェックし、項目ごとのエラーメッセージを返す
// エラーがなければ空の map を返す（登録と編集で使い回す）
func validateBookRequest(req *BookRequest) map[string]string {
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

	// 評価は 1〜5（未評価の null はOK）
	if req.Rating != nil && (*req.Rating < 1 || *req.Rating > 5) {
		errs["rating"] = "評価は1〜5で選択してください"
	}

	return errs
}

// ジャンルが選ばれている場合に、存在するジャンルか確認する
// 存在しなければ errs にエラーを追加する
func checkGenreExists(db *sql.DB, genreID *int, errs map[string]string) error {
	if genreID == nil {
		return nil
	}
	var count int
	if err := db.QueryRow("SELECT COUNT(*) FROM genres WHERE id = ?", *genreID).Scan(&count); err != nil {
		return err
	}
	if count == 0 {
		errs["genreId"] = "選択したジャンルが見つかりません"
	}
	return nil
}

// 指定した本が「ログイン中のユーザーの本」として存在するか確認する
// （ふせんの機能でも使う）
func bookBelongsToUser(db *sql.DB, bookID, userID int) (bool, error) {
	var count int
	err := db.QueryRow(
		"SELECT COUNT(*) FROM book_records WHERE id = ? AND user_id = ?",
		bookID, userID,
	).Scan(&count)
	return count > 0, err
}

// リクエストを読み込んで入力チェックまで行う（登録と編集の共通部分）
// 問題があればレスポンスを返して false を返す
func bindAndValidateBook(c *gin.Context, db *sql.DB) (BookRequest, bool) {
	var req BookRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		log.Printf("本のリクエストのバインドエラー: %v", err)
		c.JSON(http.StatusBadRequest, gin.H{"error": "入力内容が正しくありません"})
		return req, false
	}

	fieldErrors := validateBookRequest(&req)
	if err := checkGenreExists(db, req.GenreID, fieldErrors); err != nil {
		log.Printf("ジャンル確認エラー: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "サーバーエラーが発生しました"})
		return req, false
	}

	// エラーがあれば、項目ごとのエラーをまとめて返す（画面で入力欄の下に表示するため）
	if len(fieldErrors) > 0 {
		c.JSON(http.StatusBadRequest, gin.H{
			"error":  "入力内容を確認してください",
			"fields": fieldErrors,
		})
		return req, false
	}

	return req, true
}

// --- 3. ハンドラ定義 ---

// 本を登録する関数（POST /api/books）
func CreateBookHandler(c *gin.Context) {
	userID, ok := currentUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "認証が必要です"})
		return
	}

	db := database.GetDB()
	req, ok := bindAndValidateBook(c, db)
	if !ok {
		return
	}

	// user_id には「ログイン中のユーザー」を入れる
	// （リクエストの中身からは受け取らない ＝ 他人の本として登録できないようにする）
	result, err := db.Exec(
		"INSERT INTO book_records (user_id, title, author, status, genre_id, rating) VALUES (?, ?, ?, ?, ?, ?)",
		userID, req.Title, nullIfEmpty(req.Author), req.Status, req.GenreID, req.Rating,
	)
	if err != nil {
		log.Printf("本の登録エラー (UserID=%d): %v", userID, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "サーバーエラーが発生しました"})
		return
	}

	bookID, err := result.LastInsertId()
	if err != nil {
		log.Printf("登録した本のID取得エラー: %v", err)
	}

	// 201 Created は「新しく作成しました」という意味のステータスコード
	c.JSON(http.StatusCreated, gin.H{"message": "登録しました", "id": bookID})
}

// ログイン中のユーザーの本の一覧を取得する関数（GET /api/books）
func GetBooksHandler(c *gin.Context) {
	userID, ok := currentUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "認証が必要です"})
		return
	}

	// --- 検索条件を組み立てる ---
	// conditions：WHERE に並べる条件、args：? に入れる値（順番をそろえる）
	// 条件の文字列は決まった形だけを使い、ユーザーが入力した値は必ず ? で渡す
	// （値を文字列として SQL に直接つなげると、SQLインジェクションを受けるため）
	conditions := []string{"b.user_id = ?"} // 自分の本だけ（他人の本は絶対に返さない）
	args := []any{userID}

	// ステータスで絞り込む（例：?status=reading）
	status := c.Query("status")
	if status != "" {
		if !validStatuses[status] {
			c.JSON(http.StatusBadRequest, gin.H{"error": "ステータスの値が正しくありません"})
			return
		}
		conditions = append(conditions, "b.status = ?")
		args = append(args, status)
	}

	// タイトル・著者名で検索する（例：?keyword=猫）
	keyword := strings.TrimSpace(c.Query("keyword"))
	if keyword != "" {
		like := "%" + escapeLike(keyword) + "%" // 「〜を含む」という意味
		conditions = append(conditions, "(b.title LIKE ? OR b.author LIKE ?)")
		args = append(args, like, like)
	}

	where := " WHERE " + strings.Join(conditions, " AND ")

	// --- ページ送り ---
	// 何ページ目か（例：?page=2）。数字でない・1未満なら1ページ目にする
	page, err := strconv.Atoi(c.DefaultQuery("page", "1"))
	if err != nil || page < 1 {
		page = 1
	}

	db := database.GetDB()

	// 条件に合う本の総数を数える（全部で何ページあるか計算するため）
	var totalItems int
	if err := db.QueryRow("SELECT COUNT(*) FROM book_records b"+where, args...).Scan(&totalItems); err != nil {
		log.Printf("本の件数取得エラー (UserID=%d): %v", userID, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "サーバーエラーが発生しました"})
		return
	}

	// 総ページ数（例：23冊で1ページ10冊なら、3ページ）
	totalPages := (totalItems + booksPerPage - 1) / booksPerPage
	// 存在しないページを指定されたら、最後のページにする
	if totalPages > 0 && page > totalPages {
		page = totalPages
	}
	offset := (page - 1) * booksPerPage // 何冊目から取得するか

	// LIMIT：最大何冊取るか、OFFSET：何冊飛ばすか
	query := bookSelectQuery + where + " ORDER BY b.updated_at DESC, b.id DESC LIMIT ? OFFSET ?"
	queryArgs := append(args, booksPerPage, offset)

	rows, err := db.Query(query, queryArgs...)
	if err != nil {
		log.Printf("本の一覧取得エラー (UserID=%d): %v", userID, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "サーバーエラーが発生しました"})
		return
	}
	defer rows.Close() // 使い終わったら必ず閉じる

	// 本が0冊のときに JSON が null ではなく [] になるよう、空のスライスで初期化する
	books := []BookResponse{}
	for rows.Next() {
		b, err := scanBook(rows)
		if err != nil {
			log.Printf("本のデータ読み取りエラー: %v", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "サーバーエラーが発生しました"})
			return
		}
		books = append(books, b)
	}

	if err := rows.Err(); err != nil {
		log.Printf("本の一覧の読み取り中のエラー: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "サーバーエラーが発生しました"})
		return
	}

	c.JSON(http.StatusOK, gin.H{
		"books": books,
		"pagination": gin.H{
			"currentPage": page,
			"perPage":     booksPerPage,
			"totalItems":  totalItems,
			"totalPages":  totalPages,
		},
	})
}

// 本の詳細を取得する関数（GET /api/books/:id）
func GetBookHandler(c *gin.Context) {
	userID, ok := currentUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "認証が必要です"})
		return
	}

	bookID, ok := parseBookID(c)
	if !ok {
		c.JSON(http.StatusBadRequest, gin.H{"error": "本のIDが正しくありません"})
		return
	}

	// 「IDが一致」かつ「自分の本」の両方を満たすものだけを取得する
	db := database.GetDB()
	row := db.QueryRow(bookSelectQuery+" WHERE b.id = ? AND b.user_id = ?", bookID, userID)
	book, err := scanBook(row)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			// 本がない場合も、他人の本の場合も、同じ 404 を返す
			// （「その ID の本は存在する」ことを他人に知られないようにするため）
			c.JSON(http.StatusNotFound, gin.H{"error": "本が見つかりません"})
			return
		}
		log.Printf("本の詳細取得エラー (BookID=%d): %v", bookID, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "サーバーエラーが発生しました"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"book": book})
}

// 本を編集する関数（PUT /api/books/:id）
func UpdateBookHandler(c *gin.Context) {
	userID, ok := currentUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "認証が必要です"})
		return
	}

	bookID, ok := parseBookID(c)
	if !ok {
		c.JSON(http.StatusBadRequest, gin.H{"error": "本のIDが正しくありません"})
		return
	}

	db := database.GetDB()

	// 先に「自分の本か」を確認する
	// ※ UPDATE の結果（変更された行数）だけで判断すると、
	//   「内容が前と同じで変更なし」のときも 0 行になり、見つからないと誤解してしまうため
	exists, err := bookBelongsToUser(db, bookID, userID)
	if err != nil {
		log.Printf("本の存在確認エラー (BookID=%d): %v", bookID, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "サーバーエラーが発生しました"})
		return
	}
	if !exists {
		c.JSON(http.StatusNotFound, gin.H{"error": "本が見つかりません"})
		return
	}

	req, ok := bindAndValidateBook(c, db)
	if !ok {
		return
	}

	// WHERE に user_id も入れて、念のため二重に「自分の本だけ」を更新する
	_, err = db.Exec(
		`UPDATE book_records
		 SET title = ?, author = ?, status = ?, genre_id = ?, rating = ?
		 WHERE id = ? AND user_id = ?`,
		req.Title, nullIfEmpty(req.Author), req.Status, req.GenreID, req.Rating,
		bookID, userID,
	)
	if err != nil {
		log.Printf("本の更新エラー (BookID=%d): %v", bookID, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "サーバーエラーが発生しました"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "更新しました"})
}

// 本を削除する関数（DELETE /api/books/:id）
// この本のふせん（memos）も、DB の ON DELETE CASCADE によって一緒に削除される
func DeleteBookHandler(c *gin.Context) {
	userID, ok := currentUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "認証が必要です"})
		return
	}

	bookID, ok := parseBookID(c)
	if !ok {
		c.JSON(http.StatusBadRequest, gin.H{"error": "本のIDが正しくありません"})
		return
	}

	// 「IDが一致」かつ「自分の本」だけを削除する
	db := database.GetDB()
	result, err := db.Exec("DELETE FROM book_records WHERE id = ? AND user_id = ?", bookID, userID)
	if err != nil {
		log.Printf("本の削除エラー (BookID=%d): %v", bookID, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "サーバーエラーが発生しました"})
		return
	}

	// 削除された行数が 0 ＝ 本がない、または他人の本
	affected, err := result.RowsAffected()
	if err != nil {
		log.Printf("削除件数の取得エラー: %v", err)
	}
	if affected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "本が見つかりません"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "削除しました"})
}
