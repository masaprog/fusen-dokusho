package handler

import (
	"net/http"
	"testing"

	"github.com/gin-gonic/gin"
)

// 一覧・追加のハンドラは、最初に requireOwnBook で
// 「ログインしているか」「本のIDが正しいか」を確認する。そこまでを確かめる
func TestMemoHandlers_RequireOwnBook(t *testing.T) {
	// 同じチェックを2つのハンドラで確かめるため、ハンドラも表に入れる
	handlers := []struct {
		name    string
		handler gin.HandlerFunc
	}{
		{"一覧", GetMemosHandler},
		{"追加", CreateMemoHandler},
	}

	for _, h := range handlers {
		t.Run(h.name+"：ログインしていなければ401", func(t *testing.T) {
			c, w := newTestContext(http.MethodGet, "")
			c.Params = gin.Params{{Key: "id", Value: "1"}}
			h.handler(c)
			assertError(t, w, http.StatusUnauthorized, "認証が必要です")
		})

		for _, badID := range []string{"abc", "0", "-1"} {
			t.Run(h.name+"：本のIDが「"+badID+"」なら400", func(t *testing.T) {
				c, w := newTestContext(http.MethodGet, "")
				setLoginUser(c, 1, false)
				c.Params = gin.Params{{Key: "id", Value: badID}}
				h.handler(c)
				assertError(t, w, http.StatusBadRequest, "本のIDが正しくありません")
			})
		}
	}
}

func TestDeleteMemoHandler_BeforeDB(t *testing.T) {
	tests := []struct {
		name       string
		loggedIn   bool
		bookID     string
		memoID     string
		wantStatus int
		wantError  string
	}{
		{"ログインしていなければ401", false, "1", "1", http.StatusUnauthorized, "認証が必要です"},
		{"本のIDが不正なら400", true, "abc", "1", http.StatusBadRequest, "本のIDが正しくありません"},
		{"ふせんのIDが不正なら400", true, "1", "abc", http.StatusBadRequest, "ふせんのIDが正しくありません"},
		{"ふせんのIDが0なら400", true, "1", "0", http.StatusBadRequest, "ふせんのIDが正しくありません"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			c, w := newTestContext(http.MethodDelete, "")
			if tt.loggedIn {
				setLoginUser(c, 1, false)
			}
			c.Params = gin.Params{
				{Key: "id", Value: tt.bookID},
				{Key: "memoId", Value: tt.memoID},
			}
			DeleteMemoHandler(c)
			assertError(t, w, tt.wantStatus, tt.wantError)
		})
	}
}
