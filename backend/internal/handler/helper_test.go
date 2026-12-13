package handler // テストしたい関数と同じパッケージにする（小文字の関数も呼べる）

import (
	"encoding/json"
	"io"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/gin-gonic/gin"
)

// テストのときは、Gin のデバッグ用のログを出さないようにする
func init() {
	gin.SetMode(gin.TestMode)
}

// --- テストで共通して使う小さな関数（ほかの _test.go からも使える） ---

// テスト用の gin.Context と、レスポンスを記録するレコーダーを作る
// method：GET や POST、body：送る JSON（空なら本文なし）
func newTestContext(method, body string) (*gin.Context, *httptest.ResponseRecorder) {
	w := httptest.NewRecorder()
	c, _ := gin.CreateTestContext(w)

	var reader io.Reader
	if body != "" {
		reader = strings.NewReader(body)
	}
	req := httptest.NewRequest(method, "/", reader)
	req.Header.Set("Content-Type", "application/json")
	c.Request = req

	return c, w
}

// AuthMiddleware の代わりに、「ログイン中のユーザー」を Context に入れる
func setLoginUser(c *gin.Context, userID int, isAdmin bool) {
	c.Set("user", &JWTCustomClaims{
		UserID:  userID,
		Name:    "taro",
		Email:   "taro@example.com",
		IsAdmin: isAdmin,
	})
}

// 値を JSON の文字列にする（日本語や長い文字列も安全に入れられる）
func toJSON(t *testing.T, v any) string {
	t.Helper()
	b, err := json.Marshal(v)
	if err != nil {
		t.Fatalf("JSON の作成に失敗しました: %v", err)
	}
	return string(b)
}

// レスポンスの {"error": "..."} を取り出す
func responseError(t *testing.T, w *httptest.ResponseRecorder) string {
	t.Helper()
	var body map[string]any
	if err := json.Unmarshal(w.Body.Bytes(), &body); err != nil {
		t.Fatalf("レスポンスが JSON ではありません: %s", w.Body.String())
	}
	msg, _ := body["error"].(string)
	return msg
}

// ステータスコードとエラーメッセージをまとめて確認する
func assertError(t *testing.T, w *httptest.ResponseRecorder, wantStatus int, wantError string) {
	t.Helper()
	if w.Code != wantStatus {
		t.Errorf("ステータスコードは %d のはず。実際: %d（%s）", wantStatus, w.Code, w.Body.String())
	}
	if got := responseError(t, w); !strings.Contains(got, wantError) {
		t.Errorf("エラーは「%s」を含むはず。実際: 「%s」", wantError, got)
	}
}

// --- helper.go のテスト ---

func TestCurrentUserID(t *testing.T) {
	t.Run("ログインしていない（user がない）", func(t *testing.T) {
		c, _ := newTestContext(http.MethodGet, "")
		if _, ok := currentUserID(c); ok {
			t.Error("ログインしていないのに ok になった")
		}
	})

	t.Run("user の型が違う", func(t *testing.T) {
		c, _ := newTestContext(http.MethodGet, "")
		c.Set("user", "taro") // *JWTCustomClaims ではなく文字列
		if _, ok := currentUserID(c); ok {
			t.Error("型が違うのに ok になった")
		}
	})

	t.Run("ログイン中ならユーザーIDが取れる", func(t *testing.T) {
		c, _ := newTestContext(http.MethodGet, "")
		setLoginUser(c, 5, false)
		id, ok := currentUserID(c)
		if !ok || id != 5 {
			t.Errorf("(5, true) のはず。実際: (%d, %v)", id, ok)
		}
	})
}

func TestParseIDParam(t *testing.T) {
	tests := []struct {
		name   string
		value  string // URL の :id に入っている文字列
		wantID int
		wantOK bool
	}{
		{"1はOK", "1", 1, true},
		{"42はOK", "42", 42, true},
		{"0はNG", "0", 0, false},
		{"マイナスはNG", "-3", 0, false},
		{"文字はNG", "abc", 0, false},
		{"空はNG", "", 0, false},
		{"小数はNG", "1.5", 0, false},
		{"大きすぎる数はNG", "99999999999999999999", 0, false},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			c, _ := newTestContext(http.MethodGet, "")
			c.Params = gin.Params{{Key: "id", Value: tt.value}}

			id, ok := parseIDParam(c, "id")
			if id != tt.wantID || ok != tt.wantOK {
				t.Errorf("(%d, %v) のはず。実際: (%d, %v)", tt.wantID, tt.wantOK, id, ok)
			}
		})
	}
}
