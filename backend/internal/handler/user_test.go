package handler

import (
	"encoding/json"
	"net/http"
	"strings"
	"testing"
)

// ※ このファイルのテストは、どれも「DB を使う前に返す」ところだけを確かめている
//   （DB まで進むと database.GetDB() が log.Fatal でテストごと止まるため）

func TestRegisterUserHandler_InvalidInput(t *testing.T) {
	tests := []struct {
		name      string
		body      string
		wantError string
	}{
		{"JSONではない", "abc", "入力内容が正しくありません"},
		{"ユーザー名がない", `{"email":"taro@example.com","password":"password123"}`, "入力内容が正しくありません"},
		{"メールアドレスがない", `{"name":"taro","password":"password123"}`, "入力内容が正しくありません"},
		{"メールアドレスの形式が違う", `{"name":"taro","email":"taro","password":"password123"}`, "入力内容が正しくありません"},
		{"パスワードがない", `{"name":"taro","email":"taro@example.com"}`, "入力内容が正しくありません"},
		{"パスワードが7文字", `{"name":"taro","email":"taro@example.com","password":"pass123"}`, "8文字以上"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			c, w := newTestContext(http.MethodPost, tt.body)
			RegisterUserHandler(c)
			assertError(t, w, http.StatusBadRequest, tt.wantError)
		})
	}
}

func TestGetUserMeHandler(t *testing.T) {
	t.Run("ログインしていなければ401", func(t *testing.T) {
		c, w := newTestContext(http.MethodGet, "")
		GetUserMeHandler(c)
		assertError(t, w, http.StatusUnauthorized, "認証情報が見つかりません")
	})

	t.Run("user の型が違えば500", func(t *testing.T) {
		c, w := newTestContext(http.MethodGet, "")
		c.Set("user", "taro")
		GetUserMeHandler(c)
		assertError(t, w, http.StatusInternalServerError, "サーバーエラー")
	})

	t.Run("ログイン中なら自分の情報が返る", func(t *testing.T) {
		c, w := newTestContext(http.MethodGet, "")
		setLoginUser(c, 3, true)
		GetUserMeHandler(c)

		if w.Code != http.StatusOK {
			t.Fatalf("200 のはず。実際: %d", w.Code)
		}
		var got UserMeResponse
		if err := json.Unmarshal(w.Body.Bytes(), &got); err != nil {
			t.Fatalf("レスポンスが読めません: %v", err)
		}
		want := UserMeResponse{UserID: 3, Name: "taro", Email: "taro@example.com", IsAdmin: true}
		if got != want {
			t.Errorf("%+v のはず。実際: %+v", want, got)
		}
	})
}

func TestUpdateUserHandler_InvalidInput(t *testing.T) {
	t.Run("ログインしていなければ401", func(t *testing.T) {
		c, w := newTestContext(http.MethodPut, `{"name":"taro","email":"taro@example.com"}`)
		UpdateUserHandler(c)
		assertError(t, w, http.StatusUnauthorized, "認証が必要です")
	})

	tests := []struct {
		name      string
		body      map[string]string
		wantError string
	}{
		{"ユーザー名がない", map[string]string{"email": "taro@example.com"}, "入力内容が正しくありません"},
		{"メールアドレスの形式が違う", map[string]string{"name": "taro", "email": "taro"}, "入力内容が正しくありません"},
		// 英数字も日本語も「文字数」で数えていることの確認（日本語は1文字3バイト）
		{"英字21文字はNG", map[string]string{"name": strings.Repeat("a", 21), "email": "taro@example.com"}, "20文字以内"},
		{"日本語21文字はNG", map[string]string{"name": strings.Repeat("あ", 21), "email": "taro@example.com"}, "20文字以内"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			c, w := newTestContext(http.MethodPut, toJSON(t, tt.body))
			setLoginUser(c, 1, false)
			UpdateUserHandler(c)
			assertError(t, w, http.StatusBadRequest, tt.wantError)
		})
	}
}

func TestUpdatePasswordHandler_InvalidInput(t *testing.T) {
	t.Run("ログインしていなければ401", func(t *testing.T) {
		c, w := newTestContext(http.MethodPut, `{"oldPassword":"password123","newPassword":"newpassword"}`)
		UpdatePasswordHandler(c)
		assertError(t, w, http.StatusUnauthorized, "認証が必要です")
	})

	tests := []struct {
		name      string
		body      string
		wantError string
	}{
		{"今のパスワードがない", `{"newPassword":"newpassword"}`, "入力内容が正しくありません"},
		{"新しいパスワードが7文字", `{"oldPassword":"password123","newPassword":"pass123"}`, "8文字以上"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			c, w := newTestContext(http.MethodPut, tt.body)
			setLoginUser(c, 1, false)
			UpdatePasswordHandler(c)
			assertError(t, w, http.StatusBadRequest, tt.wantError)
		})
	}
}
