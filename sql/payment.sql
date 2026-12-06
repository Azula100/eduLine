-- eduLine: төлбөрийн хүснэгт.
-- fk_pay_order (payment.orderID -> orders.orderID) таны DB-д аль хэдийн байгаа бол
-- доорх CREATE TABLE IF NOT EXISTS юу ч өөрчлөхгүй. Тэр тохиолдолд `DESCRIBE payment;`
-- ажиллуулж, дутуу баганыг ALTER TABLE-ээр нэмнэ (доорх тайлбар харна уу).

CREATE TABLE IF NOT EXISTS payment (
  payID      INT AUTO_INCREMENT PRIMARY KEY,
  orderID    INT NOT NULL,
  amount     INT NOT NULL,                                   -- төгрөг, бүхэл тоо
  method     ENUM('cash','transfer','qr') NOT NULL,
  payStatus  ENUM('pending','paid','cancelled') NOT NULL DEFAULT 'paid',
  payDate    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,    -- бүртгэсэн / QR үүсгэсэн огноо
  paidDate   DATETIME NULL,                                  -- бодитоор төлөгдсөн огноо
  adminID    INT NULL,                                       -- бүртгэсэн / баталгаажуулсан админ
  qrToken    VARCHAR(64) NULL UNIQUE,                        -- QR гүйлгээний давтагдашгүй код
  note       VARCHAR(255) NULL,
  CONSTRAINT fk_pay_order FOREIGN KEY (orderID) REFERENCES orders(orderID),
  INDEX idx_pay_order (orderID)
);

-- Хэрэв payment хүснэгт өөр бүтэцтэй байгаа бол дутууг нэмнэ, жишээ нь:
-- ALTER TABLE payment ADD COLUMN method ENUM('cash','transfer','qr') NOT NULL DEFAULT 'cash';
-- ALTER TABLE payment ADD COLUMN payStatus ENUM('pending','paid','cancelled') NOT NULL DEFAULT 'paid';
-- ALTER TABLE payment ADD COLUMN paidDate DATETIME NULL;
-- ALTER TABLE payment ADD COLUMN adminID INT NULL;
-- ALTER TABLE payment ADD COLUMN qrToken VARCHAR(64) NULL UNIQUE;
-- ALTER TABLE payment ADD COLUMN note VARCHAR(255) NULL;
