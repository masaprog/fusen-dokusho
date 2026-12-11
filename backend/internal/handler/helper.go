package handler

import (
	"strconv"

	"github.com/gin-gonic/gin"
)

// ログイン中のユーザーIDを取り出す関数
// AuthMiddleware が c.Set("user", claims) で保存した情報を読む
// 本・ふせんなど、ログインが必要なハンドラで共通して使う
func currentUserID(c *gin.Context) (int, bool) {
	value, exists := c.Get("user")
	if !exists {
		return 0, false
	}

	// c.Get で取り出した値は「何の型かわからない値（any）」なので、
	// 型アサーションで *JWTCustomClaims 型として取り出す
	claims, ok := value.(*JWTCustomClaims)
	if !ok {
		return 0, false
	}

	return claims.UserID, true
}

// URL のパラメータ（:id や :memoId など）を、正の整数として取り出す
// /api/books/abc のような不正な値なら false を返す
func parseIDParam(c *gin.Context, name string) (int, bool) {
	id, err := strconv.Atoi(c.Param(name))
	if err != nil || id <= 0 {
		return 0, false
	}
	return id, true
}
