package handler

import (
	"database/sql"
	"errors"
	"log"
	"net/http"
	"time"

	"github.com/gin-gonic/gin"

	"github.com/masaprog/fusen-dokusho/backend/internal/database"
)

// アカウント画面に表示する情報のレスポンス
type AccountResponse struct {
	Name      string    `json:"name"`
	Email     string    `json:"email"`
	CreatedAt time.Time `json:"createdAt"`
}

// ログイン中のユーザーのアカウント情報を取得する関数（GET /api/account）
// /api/users/me は JWT の中身を返すだけなので「登録日」がない。
// アカウント画面では登録日も表示するため、DB から最新の情報を取得する
func GetAccountHandler(c *gin.Context) {
	userID, ok := currentUserID(c)
	if !ok {
		c.JSON(http.StatusUnauthorized, gin.H{"error": "認証が必要です"})
		return
	}

	db := database.GetDB()
	var account AccountResponse
	err := db.QueryRow(
		"SELECT name, email, created_at FROM users WHERE id = ?",
		userID,
	).Scan(&account.Name, &account.Email, &account.CreatedAt)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) {
			// ログイン中なのにユーザーがいない ＝ 管理者に削除された など
			c.JSON(http.StatusNotFound, gin.H{"error": "アカウントが見つかりません"})
			return
		}
		log.Printf("アカウント情報取得エラー (UserID=%d): %v", userID, err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "サーバーエラーが発生しました"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"account": account})
}
