package database

import (
	"database/sql"
	"fmt"
	"log"
	"os"

	_ "github.com/go-sql-driver/mysql"
)

var db *sql.DB

// DB との日時のやりとりを、すべて UTC（世界標準時）にそろえるための設定
//
//   - parseTime=true      ：DATETIME 型を Go の time.Time として受け取る
//   - loc=UTC             ：DB から読んだ日時を「UTC の時刻」として解釈する
//   - time_zone='+00:00'  ：MySQL 側でも UTC で記録する（CURRENT_TIMESTAMP など）
//     （%27 は「'」、%2B は「+」を URL 用に書き換えたもの）
//
// DB は UTC で保存して、日本時間への変換は画面（frontend）で行う
const timeParams = "parseTime=true&loc=UTC&time_zone=%27%2B00%3A00%27"

// データベース接続を初期化し、グローバル変数dbに格納する関数
func InitDB() {
	// 本番環境ではCloud Runで設定した環境変数を使ってDSNを構築する
	dbUser := os.Getenv("DB_USER")
	dbPass := os.Getenv("DB_PASSWORD")
	dbName := os.Getenv("DB_NAME")
	dbSocketPath := os.Getenv("DB_SOCKET_PATH")

	var dsn string
	if dbSocketPath != "" {
		dsn = fmt.Sprintf("%s:%s@unix(%s)/%s?charset=utf8mb4&%s",
			dbUser, dbPass, dbSocketPath, dbName, timeParams)
	} else {
		// 開発環境では.envファイルから環境変数DB_DSNを直接読み込む
		// ※ .env の DB_DSN にも、同じ時刻の設定（loc=UTC と time_zone）を入れておくこと
		dsn = os.Getenv("DB_DSN")
		if dsn == "" {
			log.Fatal("エラー: 環境変数DB_DSN（開発環境）またはDB_SOCKET_PATH（本番環境）が設定されていません")
		}
	}

	// データベースへの接続準備を行う
	conn, err := sql.Open("mysql", dsn)
	if err != nil {
		log.Fatalf("データベースへの接続準備に失敗しました: %v", err)
	}

	// データベースへの接続を試みる
	err = conn.Ping()
	if err != nil {
		log.Fatalf("データベースへの接続に失敗しました: %v", err)
	}

	log.Println("データベースへの接続に成功しました！")
	// グローバル変数dbに接続を保存する
	db = conn
}

// 初期化されたデータベース接続を返す関数
func GetDB() *sql.DB {
	if db == nil {
		log.Fatal("データベースが初期化されていません")
	}
	return db
}
