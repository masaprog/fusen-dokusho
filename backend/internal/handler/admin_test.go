package handler

import (
	"errors"
	"net/http"
	"testing"

	"github.com/gin-gonic/gin"
)

func TestAdminLoginHandler_InvalidInput(t *testing.T) {
	tests := []struct {
		name string
		body string
	}{
		{"JSONではない", "abc"},
		{"メールアドレスがない", `{"password":"password123"}`},
		{"メールアドレスの形式が違う", `{"email":"admin","password":"password123"}`},
		{"パスワードがない", `{"email":"admin@example.com"}`},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			c, w := newTestContext(http.MethodPost, tt.body)
			AdminLoginHandler(c)
			assertError(t, w, http.StatusBadRequest, "メールアドレスまたはパスワードが正しくありません")
		})
	}
}

func TestDeleteAdminMemberHandler_BeforeDB(t *testing.T) {
	tests := []struct {
		name       string
		loggedIn   bool
		memberID   string
		wantStatus int
		wantError  string
	}{
		{"ログインしていなければ401", false, "2", http.StatusUnauthorized, "認証が必要です"},
		{"IDが不正なら400", true, "abc", http.StatusBadRequest, "メンバーのIDが正しくありません"},
		// 画面設計書：管理者アカウント自身は削除できない（DB を見る前に断る）
		{"自分自身は削除できない", true, "1", http.StatusBadRequest, "自分のアカウントは削除できません"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			c, w := newTestContext(http.MethodDelete, "")
			if tt.loggedIn {
				setLoginUser(c, 1, true) // ログイン中の管理者は ID=1
			}
			c.Params = gin.Params{{Key: "id", Value: tt.memberID}}
			DeleteAdminMemberHandler(c)
			assertError(t, w, tt.wantStatus, tt.wantError)
		})
	}
}

// issueAuthCookie で作った Cookie の中の JWT が、本物として検証できるか
func TestIssueAuthCookie(t *testing.T) {
	// テスト中だけ鍵を差し替えて、終わったら元に戻す
	original := JWTSecret
	JWTSecret = []byte("test-secret")
	t.Cleanup(func() { JWTSecret = original })

	c, w := newTestContext(http.MethodPost, "")
	user := userForAuth{ID: 7, Name: "admin", Email: "admin@example.com", IsAdmin: true}
	if err := issueAuthCookie(c, user); err != nil {
		t.Fatalf("エラーにならないはず: %v", err)
	}

	// レスポンスの中から authToken の Cookie を探す
	var cookie *http.Cookie
	for _, ck := range w.Result().Cookies() {
		if ck.Name == AuthTokenCookieName {
			cookie = ck
		}
	}
	if cookie == nil {
		t.Fatal("authToken の Cookie がセットされていない")
	}

	// JavaScript から読めない（HttpOnly）ようになっているか
	if !cookie.HttpOnly {
		t.Error("Cookie は HttpOnly のはず")
	}

	// 中の JWT を検証して、ユーザーの情報が正しく入っているか
	claims, err := VerifyToken(cookie.Value)
	if err != nil {
		t.Fatalf("Cookie の JWT が検証できない: %v", err)
	}
	if claims.UserID != 7 || !claims.IsAdmin {
		t.Errorf("UserID=7・管理者 のはず。実際: UserID=%d, IsAdmin=%v", claims.UserID, claims.IsAdmin)
	}
}

func TestRespondServerError(t *testing.T) {
	c, w := newTestContext(http.MethodGet, "")
	respondServerError(c, "テスト用のエラー", errors.New("DB が落ちた"))

	// 利用者には、中身（DB が落ちた など）を見せずに、決まったメッセージだけを返す
	assertError(t, w, http.StatusInternalServerError, "サーバーエラーが発生しました")
	if got := responseError(t, w); got != "サーバーエラーが発生しました" {
		t.Errorf("内部のエラー内容を返してはいけない。実際: %s", got)
	}
}

// gin.HandlerFunc として使えることの確認（ルートに登録できる形か）
var _ gin.HandlerFunc = AdminLoginHandler
