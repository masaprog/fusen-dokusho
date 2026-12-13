package handler

import (
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

// テスト用のトークンを作る小さな関数
// secret：署名に使う鍵、exp：有効期限
func makeToken(secret []byte, exp time.Time) string {
	claims := &JWTCustomClaims{
		UserID: 1,
		Name:   "taro",
		Email:  "taro@example.com",
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(exp),
		},
	}
	token, _ := jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString(secret)
	return token
}

func TestVerifyToken(t *testing.T) {
	// テスト中はこの鍵を「サーバーの本物の鍵」として使う
	JWTSecret = []byte("test-secret")

	t.Run("正しいトークンは通る", func(t *testing.T) {
		token := makeToken(JWTSecret, time.Now().Add(1*time.Hour))
		claims, err := VerifyToken(token)
		if err != nil {
			t.Fatalf("エラーにならないはず: %v", err)
		}
		if claims.UserID != 1 {
			t.Errorf("UserIDは1のはず。実際: %d", claims.UserID)
		}
	})

	t.Run("別の鍵で作ったトークン（ニセモノ）は弾く", func(t *testing.T) {
		token := makeToken([]byte("wrong-secret"), time.Now().Add(1*time.Hour))
		if _, err := VerifyToken(token); err == nil {
			t.Error("ニセモノのトークンが通ってしまった")
		}
	})

	t.Run("期限切れのトークンは弾く", func(t *testing.T) {
		token := makeToken(JWTSecret, time.Now().Add(-1*time.Hour)) // 1時間前に期限切れ
		if _, err := VerifyToken(token); err == nil {
			t.Error("期限切れのトークンが通ってしまった")
		}
	})

	t.Run("でたらめな文字列は弾く", func(t *testing.T) {
		if _, err := VerifyToken("abc.def.ghi"); err == nil {
			t.Error("でたらめな文字列が通ってしまった")
		}
	})
}