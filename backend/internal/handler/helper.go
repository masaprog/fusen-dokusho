package handler

import "github.com/gin-gonic/gin"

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
