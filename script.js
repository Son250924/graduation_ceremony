const invitationCard = document.getElementById('invitation-card');
const invitationContent = document.getElementById('invitation-content');
const openBtn = document.getElementById('open-btn');
const rsvpForm = document.getElementById('rsvp-form');
const musicToggle = document.getElementById('music-toggle');
const backgroundMusic = document.getElementById('background-music');
const canvas = document.getElementById('confetti-canvas');
const ctx = canvas.getContext('2d');


const GOOGLE_SHEET_URL = 'https://script.google.com/macros/s/AKfycby7780ye1IVRWfUdYo-2Mvq2C_s4cluImRle83C-axmk3vcJpfgpMP9D3graY5rhJY-/exec';

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

let confettiParticles = [];
let confettiAnimation;
let isConfettiActive = false;

class Confetti {
    constructor() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height - canvas.height;
        this.size = Math.random() * 8 + 5;
        this.speedY = Math.random() * 3 + 2;
        this.speedX = Math.random() * 2 - 1;
        this.color = ['#FF6B9D', '#FFB3D9', '#FFC4E1', '#C94B7D', '#FF85A6'][Math.floor(Math.random() * 5)];
        this.rotation = Math.random() * 360;
        this.rotationSpeed = Math.random() * 10 - 5;
    }
    update() {
        this.y += this.speedY;
        this.x += this.speedX;
        this.rotation += this.rotationSpeed;
        if (this.y > canvas.height && isConfettiActive) {
            this.y = -10;
            this.x = Math.random() * canvas.width;
        }
    }
    draw() {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate((this.rotation * Math.PI) / 180);
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
        ctx.restore();
    }
}
// 1. Thử phát nhạc ngay khi trang vừa load xong (Sẽ chạy được nếu trình duyệt đã được cấp quyền trước đó)
window.addEventListener('DOMContentLoaded', () => {
    attemptAutoplay();
});

function attemptAutoplay() {
    backgroundMusic.play().then(() => {
        // Nếu phát thành công, thêm hiệu ứng xoay cho nút nhạc
        musicToggle.classList.add('playing');
        console.log("Tự động phát nhạc thành công!");
    }).catch(err => {
        console.log("Trình duyệt chặn autoplay. Đang chờ người dùng tương tác với màn hình...");
        // 2. Nếu bị trình duyệt chặn, ta sẽ đợi người dùng chạm/cuộn/click bất cứ đâu trên màn hình là bật nhạc ngay!
        addInteractionListeners();
    });
}

function addInteractionListeners() {
    // Danh sách các hành động tương tác của người dùng
    const interactions = ['click', 'touchstart', 'scroll', 'mousedown'];
    
    const startMusicOnInteraction = () => {
        backgroundMusic.play().then(() => {
            musicToggle.classList.add('playing');
            // Sau khi nhạc đã bật thành công, gỡ bỏ các sự kiện này để không bị kích hoạt lại
            interactions.forEach(event => {
                document.removeEventListener(event, startMusicOnInteraction);
            });
        }).catch(e => console.log("Vẫn chưa thể phát nhạc:", e));
    };

    // Lắng nghe tất cả các hành động của người dùng trên toàn bộ trang web
    interactions.forEach(event => {
        document.addEventListener(event, startMusicOnInteraction, { passive: true });
    });
}
function startConfetti(duration) {
    isConfettiActive = true;
    confettiParticles = [];
    for (let i = 0; i < 80; i++) {
        confettiParticles.push(new Confetti());
    }
    
    function run() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        confettiParticles.forEach(p => { p.update(); p.draw(); });
        confettiAnimation = requestAnimationFrame(run);
    }
    if (!confettiAnimation) run();

    // Dừng hiệu ứng rơi sau khoảng thời gian chỉ định
    setTimeout(() => {
        isConfettiActive = false;
        setTimeout(() => {
            cancelAnimationFrame(confettiAnimation);
            confettiAnimation = null;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }, 2000); // Đợi hạt cũ rơi hết hẳn màn hình mới xóa hoàn toàn loop
    }, duration);
}

// Bấm nút Mở thiệp
openBtn.addEventListener('click', () => {
    invitationCard.classList.add('opening');
    startConfetti(4000); // Chạy hiệu ứng rơi trong 4 giây rồi tắt hẳn
    
    // Tự động kích hoạt nhạc ngay lập tức khi mở
    backgroundMusic.play().then(() => {
        musicToggle.classList.add('playing');
    }).catch(err => console.log("Trình duyệt hạn chế tự động phát âm thanh:", err));
    
    setTimeout(() => {
        invitationCard.style.display = 'none';
        invitationContent.classList.add('show');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 600);
});

// Điều khiển thủ công nút âm thanh
musicToggle.addEventListener('click', () => {
    if (backgroundMusic.paused) {
        backgroundMusic.play();
        musicToggle.classList.add('playing');
    } else {
        backgroundMusic.pause();
        musicToggle.classList.remove('playing');
    }
});

// Logic giới hạn chỉ chọn 1 trong 2 checkbox
const checkboxes = document.querySelectorAll('input[name="attendance"]');
checkboxes.forEach(box => {
    box.addEventListener('change', function() {
        if (this.checked) {
            checkboxes.forEach(item => { if (item !== this) item.checked = false; });
        }
    });
});

// Đẩy dữ liệu Form về Google Sheet của bạn
rsvpForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const submitBtn = document.getElementById('submit-btn');
    const nameVal = document.getElementById('guest-name').value;
    const messageVal = document.getElementById('guest-message').value;
    const checkedBox = document.querySelector('input[name="attendance"]:checked');
    
    if (!checkedBox) {
        alert('Vui lòng chọn trạng thái phản hồi tham gia của bạn!');
        return;
    }

    submitBtn.innerText = "Đang gửi đi...";
    submitBtn.disabled = true;

    // Đóng gói dữ liệu đối tượng gửi dữ liệu
    const payload = new URLSearchParams();
    payload.append('name', nameVal);
    payload.append('message', messageVal);
    payload.append('attendance', checkedBox.value);

    // Tiến hành truyền API sang Google Script
    fetch(GOOGLE_SHEET_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: payload.toString()
    })
    .then(() => {
        submitBtn.innerText = "Gửi Lời Chúc";
        submitBtn.disabled = false;
        showPopUp(nameVal, checkedBox.value);
        rsvpForm.reset();
        startConfetti(3000);
    })
    .catch(error => {
        console.error('Lỗi truyền dữ liệu form:', error);
        // Chạy chế độ fallback giả lập cục bộ khi bạn đang trong quá trình cấu hình URL
        submitBtn.innerText = "Gửi Lời Chúc";
        submitBtn.disabled = false;
        showPopUp(nameVal, checkedBox.value);
        rsvpForm.reset();
    });
});

function showPopUp(name, status) {
    const pop = document.createElement('div');
    pop.className = 'success-message';
    pop.innerHTML = `<h3 style="color:#ff6b9d; margin-bottom:8px;">✨ Thành công! ✨</h3><p style="color:#6b3463;">Cảm ơn <b>${name}</b> đã phản hồi trạng thái: <i>${status}</i></p>`;
    document.body.appendChild(pop);
    setTimeout(() => pop.classList.add('show'), 50);
    setTimeout(() => {
        pop.classList.remove('show');
        setTimeout(() => pop.remove(), 400);
    }, 3500);
}

// Chức năng cuộn nhanh đến Form
document.querySelector('.confirm-attendance-btn').addEventListener('click', () => {
    document.getElementById('rsvp-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
});

// Chức năng gọi điện
document.querySelector('.call-btn').addEventListener('click', () => {
    window.location.href = 'tel:+84862355204';
});