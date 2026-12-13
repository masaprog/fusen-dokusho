package handler

import (
	"net/http"
	"testing"
)

// GetAccountHandler は、ログインチェックのすぐ後で DB を使うので、
// DB なしで確かめられるのは「ログインしていないとき」だけ
func TestGetAccountHandler_NotLoggedIn(t *testing.T) {
	c, w := newTestContext(http.MethodGet, "")
	GetAccountHandler(c)
	assertError(t, w, http.StatusUnauthorized, "認証が必要です")
}
