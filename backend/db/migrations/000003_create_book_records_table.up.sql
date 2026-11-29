CREATE TABLE book_records (
    id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id    BIGINT       NOT NULL,
    genre_id   BIGINT       NULL,
    title      VARCHAR(255) NOT NULL,
    author     VARCHAR(255) NULL,
    status     ENUM('want_to_read', 'reading', 'finished') NOT NULL DEFAULT 'want_to_read',
    rating     TINYINT      NULL,
    created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_books_user  FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE,
    CONSTRAINT fk_books_genre FOREIGN KEY (genre_id) REFERENCES genres(id) ON DELETE RESTRICT,
    CONSTRAINT chk_books_rating CHECK (rating BETWEEN 1 AND 5)
);