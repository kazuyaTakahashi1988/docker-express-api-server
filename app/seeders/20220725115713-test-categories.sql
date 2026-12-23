INSERT INTO Categories (category_name, createdAt, updatedAt)
SELECT s.category_name, NOW(), NOW()
FROM (
  VALUES
    ROW(1, 'エンターテインメントと趣味'),
    ROW(2, '音楽、映画、本'),
    ROW(3, 'アニメ、漫画、ゲーム'),
    ROW(4, '暮らしと生活ガイド'),
    ROW(5, '料理、レシピ'),
    ROW(6, 'ペット、動物'),
    ROW(7, '健康、美容とファッション'),
    ROW(8, 'スポーツ'),
    ROW(9, '旅行、海外'),
    ROW(10, '生き方と恋愛、人間関係の悩み'),
    ROW(11, '子育てと学校'),
    ROW(12, 'マナー、冠婚葬祭'),
    ROW(13, '年中行事')
) AS s (seq, category_name)
LEFT JOIN Categories c ON c.category_name = s.category_name
WHERE c.id IS NULL
ORDER BY s.seq;
