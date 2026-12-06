package handler

import (
	"log"
	"net/http"

	"github.com/gin-gonic/gin"

	"github.com/masaprog/fusen-dokusho/backend/internal/database"
)

// ジャンルのレスポンス
type GenreResponse struct {
	ID   int    `json:"id"`
	Name string `json:"name"`
}

// ジャンルの一覧を取得する関数（GET /api/genres）
// 本の登録・編集画面の「ジャンル」の選択肢に使う
func GetGenresHandler(c *gin.Context) {
	db := database.GetDB()
	rows, err := db.Query("SELECT id, name FROM genres ORDER BY id")
	if err != nil {
		log.Printf("ジャンル一覧取得エラー: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "サーバーエラーが発生しました"})
		return
	}
	defer rows.Close()

	genres := []GenreResponse{}
	for rows.Next() {
		var g GenreResponse
		if err := rows.Scan(&g.ID, &g.Name); err != nil {
			log.Printf("ジャンルのデータ読み取りエラー: %v", err)
			c.JSON(http.StatusInternalServerError, gin.H{"error": "サーバーエラーが発生しました"})
			return
		}
		genres = append(genres, g)
	}

	if err := rows.Err(); err != nil {
		log.Printf("ジャンル一覧の読み取り中のエラー: %v", err)
		c.JSON(http.StatusInternalServerError, gin.H{"error": "サーバーエラーが発生しました"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"genres": genres})
}
