package handler // テストしたい関数と同じパッケージにする（小文字の関数も呼べる）

import (
	"strings"
	"testing"
)

// ポインタ（*int）を作るための小さな関数
func intPtr(n int) *int { return &n }

func TestValidateBookRequest(t *testing.T) {
	// 「テーブル駆動テスト」：テストケースを表のように並べるGoの定番の書き方
	tests := []struct {
		name      string      // テストケースの名前
		req       BookRequest // 入力
		wantField string      // エラーになるはずの項目（"" ならエラーなし）
	}{
		{"正常：タイトルだけ", BookRequest{Title: "坊っちゃん"}, ""},
		{"タイトルが空", BookRequest{Title: ""}, "title"},
		{"タイトルがスペースだけ", BookRequest{Title: "   "}, "title"},
		{"タイトルが255文字はOK", BookRequest{Title: strings.Repeat("あ", 255)}, ""},
		{"タイトルが256文字はNG", BookRequest{Title: strings.Repeat("あ", 256)}, "title"},
		{"ステータスが不正", BookRequest{Title: "本", Status: "unknown"}, "status"},
		{"評価0はNG", BookRequest{Title: "本", Rating: intPtr(0)}, "rating"},
		{"評価5はOK", BookRequest{Title: "本", Rating: intPtr(5)}, ""},
		{"評価6はNG", BookRequest{Title: "本", Rating: intPtr(6)}, "rating"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			errs := validateBookRequest(&tt.req)

			if tt.wantField == "" && len(errs) > 0 {
				t.Errorf("エラーなしのはずが、エラーが出た: %v", errs)
			}
			if tt.wantField != "" {
				if _, ok := errs[tt.wantField]; !ok {
					t.Errorf("%s のエラーが出るはずが、出なかった: %v", tt.wantField, errs)
				}
			}
		})
	}
}

// ステータスが空なら「読みたい」になる、という仕様の確認
func TestValidateBookRequest_DefaultStatus(t *testing.T) {
	req := BookRequest{Title: "本"}
	validateBookRequest(&req)
	if req.Status != "want_to_read" {
		t.Errorf("初期値は want_to_read のはず。実際: %s", req.Status)
	}
}

func TestEscapeLike(t *testing.T) {
	got := escapeLike("100%_OK")
	want := `100\%\_OK`
	if got != want {
		t.Errorf("got %q, want %q", got, want)
	}
}