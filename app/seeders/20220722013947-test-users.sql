-- テスト用パスワード secretsecret の bcrypt ハッシュ
INSERT INTO Users (name, email, password, createdAt, updatedAt)
SELECT s.name, s.email, s.password, NOW(), NOW()
FROM (
  VALUES
    ROW(1, '太郎', 'taro@example.com', '$2b$08$skukEjrjaE8ctAbUTxQtaeLbhqHrqzp7F983WCo61Sj81oUgDH2dq'),
    ROW(2, '次郎', 'jiro@example.com', '$2b$08$vKz0YOMkiirKIVpeXJDFA.QOlImCvrwx.AlvdS33I4q4xS/1jcyz.'),
    ROW(3, '一郎', 'ichiro@example.com', '$2b$08$QE5fVmCfRpGBT..m0fqEK.KSfUsdSLCrEBdNlownxlFn1mRK3AwLK'),
    ROW(4, '二郎', 'niro@example.com', '$2b$08$d6nyscWMVJO54yWsAfM8YegsyYpl/C9ZYLRGuY3dsIOWkEgkTz422'),
    ROW(5, '三郎', 'saburo@example.com', '$2b$08$5qRH8z.CQUhjUZWjptplAOhyx0/K3hiRPSBo9ieTcCYBZPBp3rz76')
) AS s (seq, name, email, password)
LEFT JOIN Users u ON u.email = s.email
WHERE u.id IS NULL
ORDER BY s.seq;
