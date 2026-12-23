INSERT INTO Posts (user_id, category_id, title, content, image, createdAt, updatedAt)
SELECT u.id, c.id, s.title, s.content, '', NOW(), NOW()
FROM (
  VALUES
    ROW(1, 'taro@example.com', 'エンターテインメントと趣味', 'メーカ製PC、自作PC、ショップブランドPC',
        REPEAT('ダミーテキスト：メーカ製PC、自作PC、ショップブランドPC', 12)),
    ROW(2, 'jiro@example.com', '音楽、映画、本', '「断腸亭にちじょう (1) 」について。',
        REPEAT('ダミーテキスト：断腸亭にちじょう (1) 」について。', 5)),
    ROW(3, 'ichiro@example.com', 'アニメ、漫画、ゲーム', '麦ちょこでよく喧嘩します。',
        REPEAT('ダミーテキスト：麦ちょこでよく喧嘩します。', 9)),
    ROW(4, 'taro@example.com', 'エンターテインメントと趣味', '授業参観に行きたくありません…',
        REPEAT('ダミーテキスト：授業参観に行きたくありません…', 10)),
    ROW(5, 'jiro@example.com', '音楽、映画、本', '私の考え方は間違っていると思いますか？',
        REPEAT('ダミーテキスト：私の考え方は間違っていると思いますか？', 7)),
    ROW(6, 'taro@example.com', 'エンターテインメントと趣味', 'コレのこと何て呼びますか？',
        REPEAT('ダミーテキスト：コレのこと何て呼びますか？', 11)),
    ROW(7, 'jiro@example.com', '音楽、映画、本', '駒野を許す」とか「皆よくがんばった」とか',
        REPEAT('ダミーテキスト：駒野を許す」とか「皆よくがんばった」とか', 7)),
    ROW(8, 'ichiro@example.com', 'アニメ、漫画、ゲーム', 'エアコンメーカーでおすすめ教えてください。',
        REPEAT('ダミーテキスト：エアコンメーカーでおすすめ教えてください。', 8)),
    ROW(9, 'taro@example.com', 'エンターテインメントと趣味', 'コロンビア選手のハンドは一発退場になるほど悪質なプレーなのですか？',
        REPEAT('ダミーテキスト：コロンビア選手のハンドは一発退場になるほど悪質なプレーなのですか？', 10)),
    ROW(10, 'jiro@example.com', '音楽、映画、本', '海外旅行に詳しい人に聞きたいです。',
        REPEAT('ダミーテキスト：海外旅行に詳しい人に聞きたいです。', 12)),
    ROW(11, 'ichiro@example.com', 'アニメ、漫画、ゲーム', '海外に長く住んで、、、',
        REPEAT('ダミーテキスト：海外に長く住んで、、、', 8))
) AS s (seq, email, category_name, title, content)
-- 参照先がなければ NOT NULL 制約で失敗させ、履歴も残さない。
LEFT JOIN Users u ON u.email = s.email
LEFT JOIN (
  SELECT category_name, MIN(id) AS id FROM Categories GROUP BY category_name
) c ON c.category_name = s.category_name
LEFT JOIN Posts p ON p.user_id = u.id AND p.category_id = c.id AND p.title = s.title
WHERE p.id IS NULL
ORDER BY s.seq;
