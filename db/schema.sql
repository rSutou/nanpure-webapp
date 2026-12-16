-- ナンプレの問題テーブル。
-- initial:  出題盤面（81文字、0 が空きマス）
-- solution: 整合チェック・テスト用の解。回答判定そのものはルール検証で行う
CREATE TABLE puzzles (
  id       serial PRIMARY KEY,
  initial  char(81) NOT NULL CHECK (initial  ~ '^[0-9]{81}$'),
  solution char(81) NOT NULL CHECK (solution ~ '^[1-9]{81}$')
);
