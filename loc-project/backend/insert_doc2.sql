INSERT INTO knowledge_base (type, title, content, file_name, is_active)
VALUES (
  'document',
  'Toán tài chính 12: Lãi suất, Lãi đơn, Lãi kép & Định lượng lạm phát',
  '# CHUYÊN ĐỀ TOÁN TÀI CHÍNH 12: LÃI SUẤT, LÃI ĐƠN, LÃI KÉP & ĐỊNH LƯỢNG LẠM PHÁT
*Nguồn tham chiếu: Chuyên đề học tập Toán 12 (Bộ sách Kết nối tri thức với cuộc sống) - Bộ Giáo dục và Đào tạo (2024)*

---

## 1. KHÁI NIỆM TIỀN VỐN VÀ LÃI SUẤT
- **Tiền vốn (hay tiền gốc - P):** Số tiền vay của một cá nhân từ ngân hàng/tổ chức tín dụng dưới hình thức cho vay, hoặc số tiền vay của ngân hàng từ một cá nhân dưới hình thức tài khoản tiết kiệm.
- **Tiền lãi (I):** Thu nhập từ một khoản vay bằng tiền tệ. Đây là số tiền mà người đi vay phải trả cho người cho vay, để bù đắp cho lợi ích của việc nắm giữ một lượng tiền trong một khoảng thời gian nhất định.
- **Lãi suất (r):** Tỉ lệ mà theo đó tiền lãi được người vay trả cho việc sử dụng tiền mà họ vay từ người cho vay. Lãi suất thường được thể hiện như là tỉ lệ phần trăm của tiền gốc trong khoảng thời gian một năm (annual interest rate), hoặc quy đổi theo tháng, quý.
- **Kết luận:** Lãi suất là tỷ lệ phần trăm người đi vay trả cho người cho vay tính trên số tiền gốc trong một khoảng thời gian nhất định, đồng thời là khoản sinh lời từ tiền gửi tiết kiệm hoặc đầu tư.

---

## 2. LÃI ĐƠN (SIMPLE INTEREST)

### 2.1. Khái niệm
Lãi đơn là phương thức tính lãi mà tiền lãi sau mỗi kì không được nhập vào vốn để tính lãi cho kì sau. Tiền lãi của mỗi kì đều được tính theo vốn gốc ban đầu và đều bằng nhau. Thường áp dụng cho các khoản vay hoặc đầu tư ngắn hạn.

### 2.2. Công thức tính lãi đơn
Nếu gửi/vay một khoản tiền vốn $P$ với lãi suất đơn là $r$ mỗi năm trong thời hạn $t$ năm:
- **Số tiền lãi nhận được:**
  $$I = P \cdot r \cdot t$$
- **Tổng số tiền $A$ nhận được sau $t$ năm (cả vốn lẫn lãi):**
  $$A = P + I = P(1 + r \cdot t)$$

### 2.3. Bài tập ứng dụng
- **Đề bài:** Anh Hưng cho một tổ chức tín dụng vay 50 triệu đồng trong thời hạn 6 tháng theo thể thức lãi đơn. Lãi suất năm của khoản cho vay này là bao nhiêu nếu số tiền anh Hưng nhận được sau 6 tháng là 52 triệu đồng?
- **Lời giải:**
  - Tiền vốn ban đầu: $P = 50\text{ triệu đồng}$.
  - Tổng số tiền nhận được: $A = 52\text{ triệu đồng} \Rightarrow I = A - P = 2\text{ triệu đồng}$.
  - Thời gian: $t = 6\text{ tháng} = \frac{6}{12} = 0,5\text{ năm}$.
  - Áp dụng công thức: $I = P \cdot r \cdot t \Rightarrow r = \frac{I}{P \cdot t} = \frac{2}{50 \cdot 0,5} = 0,08 = 8\%/\text{năm}$.

---

## 3. LÃI KÉP (COMPOUND INTEREST)

### 3.1. Khái niệm
Lãi kép là phương thức tính lãi mà tiền lãi sau mỗi kì được nhập vào tiền vốn để được tiền vốn mới, dùng để tính lãi cho kì tiếp theo ("lãi mẹ đẻ lãi con"). Nhờ cơ chế này, người gửi hưởng lãi trên cả số vốn ban đầu và phần lãi đã tích lũy.

### 3.2. Công thức tính lãi kép định kỳ
Số tiền $A$ thu được sau $t$ năm do một khoản vốn $P$ được đầu tư theo thể thức lãi kép theo định kì, với lãi suất hằng năm $r$ và được tính lãi $n$ kì mỗi năm:
$$A = P \left(1 + \frac{r}{n}\right)^{n \cdot t}$$
*(Trong đó: $P$ là tiền gốc, $r$ là lãi suất năm, $n$ là số lần ghép lãi trong 1 năm, $t$ là số năm, $n \cdot t$ là tổng số kỳ ghép lãi).*

### 3.3. Bài tập so sánh Lãi đơn và Lãi kép
- **Đề bài:** Bác An có 500 triệu đồng muốn gửi ngân hàng trong 9 tháng. Bác phân vân giữa hai phương án:
  - *Phương án 1:* Tiền gửi tính theo lãi đơn, lãi suất năm $6,1\%$.
  - *Phương án 2:* Tiền gửi tính theo lãi kép kì hạn 1 tháng, lãi suất năm $6\%$.
  Hỏi hình thức gửi tiền nào có lợi hơn cho bác An?
- **Lời giải:**
  - *Theo Phương án 1 (Lãi đơn):*
    $t = \frac{9}{12} = 0,75\text{ năm}$.
    $A_1 = 500 \cdot (1 + 0,061 \cdot 0,75) = 522,875\text{ triệu đồng}$.
  - *Theo Phương án 2 (Lãi kép):*
    $r = 0,06$, mỗi năm ghép lãi 12 kì ($n = 12$). Thời hạn gửi 9 tháng tương ứng 9 kì ghép lãi ($n \cdot t = 9$).
    $A_2 = 500 \cdot \left(1 + \frac{0,06}{12}\right)^9 = 500 \cdot (1,005)^9 \approx 522,955\text{ triệu đồng}$.
  - *Kết luận:* Vì $A_2 > A_1$ ($522,955 > 522,875$) nên Phương án 2 (Lãi kép theo tháng) có lợi hơn cho bác An.

---

## 4. ĐỊNH LƯỢNG LẠM PHÁT & GIÁ TRỊ THỰC TẾ CỦA ĐỒNG TIỀN

### 4.1. Khái niệm và Chỉ số giá tiêu dùng CPI
- **Lạm phát:** Là sự tăng mức giá chung một cách liên tục của hàng hoá, dịch vụ theo thời gian và là sự mất giá trị của đồng tiền, phản ánh sự suy giảm sức mua trên một đơn vị tiền tệ.
- **Chỉ số CPI:** Đo lường mức giá trung bình của giỏ hàng hóa, dịch vụ thiết yếu so với năm gốc.
- **Công thức tính tỷ lệ lạm phát giữa năm $t$ và năm gốc $0$:**
  $$\text{Tỉ lệ lạm phát} = \frac{\text{CPI}_t - \text{CPI}_0}{\text{CPI}_0} \times 100\%$$

### 4.2. Các bài tập định lượng từ cơ bản đến nâng cao
- **Bài tập 1 (Khởi động):**
  CPI năm 2020 là $\text{CPI}_0 = 100$. Năm 2025 là $\text{CPI}_{2025} = 118,5$.
  Tỉ lệ lạm phát giai đoạn 2020 – 2025 là:
  $$\text{Tỉ lệ lạm phát} = \frac{118,5 - 100}{100} \times 100\% = 18,5\%$$

- **Bài tập 2 (Vận dụng):**
  Tỉ lệ lạm phát giữa năm 2022 và 2024 là $7,2\%$. Năm gốc $\text{CPI}_{2022} = 125$.
  Tính $\text{CPI}_{2024}$:
  $$\frac{\text{CPI}_{2024} - 125}{125} = 0,072 \Rightarrow \text{CPI}_{2024} = 125 + (125 \times 0,072) = 134$$

- **Bài tập 3 (Nâng cao - Hiểu bản chất lãi suất danh nghĩa vs Giá trị thực):**
  - *Đề bài:* Một người gửi tiết kiệm 300 triệu đồng kỳ hạn 1 năm vào đầu năm 2024 với lãi suất danh nghĩa $8\%/\text{năm}$.
    1. Tính tổng số tiền nhận được vào đầu năm 2025.
    2. Biết $\text{CPI}_{2024} = 110$ và $\text{CPI}_{2025} = 118,8$. Tính tỷ lệ lạm phát năm 2025 so với 2024.
    3. Số tiền nhận được năm 2025 thực tế mua được lượng hàng hóa tương đương bao nhiêu tiền ở thời điểm 2024? Sức mua tăng hay giảm?
  - *Lời giải:*
    1. Tổng số tiền danh nghĩa nhận được:
       $$300 \times (1 + 0,08) = 324\text{ triệu đồng}$$
    2. Tỉ lệ lạm phát năm 2025:
       $$\text{Tỉ lệ lạm phát} = \frac{118,8 - 110}{110} \times 100\% = \frac{8,8}{110} \times 100\% = 8\%$$
    3. Giá trị thực tế sức mua của số tiền nhận được:
       $$\text{Giá trị thực} = \frac{\text{Số tiền nhận được năm 2025}}{1 + \text{Tỉ lệ lạm phát}} = \frac{324}{1 + 0,08} = 300\text{ triệu đồng}$$
    - *Ý nghĩa thực tiễn:* Dù số tiền trong sổ tiết kiệm tăng thêm 24 triệu đồng ($324\text{ triệu}$), nhưng do lạm phát cũng tăng đúng $8\%$, sức mua thực tế của số tiền đó năm 2025 chỉ tương đương đúng $300\text{ triệu đồng}$ năm 2024. Tài sản người gửi không hề sinh lời về mặt sức mua thực tế (lãi suất thực tế bằng $0\%$).
',
  'chuyen_de_lai_suat_toan_12.md',
  1
);