INSERT INTO atdym (user, title, url)
WITH RECURSIVE seq(n) AS (
  SELECT 1
  UNION ALL
  SELECT n + 1 FROM seq WHERE n < 120
)
SELECT
  '00000000-0000-4000-8000-000000000000',
  'サンプル ' || n,
  'https://example.com/sample/' || n
FROM seq;

INSERT INTO atdym (user, title, url) VALUES ('00000000-0000-4000-8000-000000000000', 'Atdym', 'https://atdym.feelmy.net/');
INSERT INTO atdym (user, title, url) VALUES ('00000000-0000-4000-8000-000000000000', 'ebith/atdym', 'https://github.com/ebith/atdym');
INSERT INTO atdym (user, title, url) VALUES ('00000000-0000-4000-8000-000000000000', '日本語のタイトル', 'https://example.com/ja');
INSERT INTO atdym (user, title, url) VALUES ('00000000-0000-4000-8000-000000000000', 'ああああああああああああああああああああ長いタイトルああああああああああああああああああああ', 'https://example.com/long');
INSERT INTO atdym (user, title, url) VALUES ('00000000-0000-4000-8000-000000000000', '', 'https://example.com/untitled');
