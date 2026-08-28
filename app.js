const videoInput = document.getElementById('videoInput');
const mainVideo = document.getElementById('mainVideo');
const videoUrlInput = document.getElementById('videoUrl');
const loopToggle = document.getElementById('loopToggle');
const chromaToggle = document.getElementById('chromaToggle');
const fpsRange = document.getElementById('fpsRange');
const fpsVal = document.getElementById('fpsVal');
const progressText = document.getElementById('progressText');
const canvas = document.getElementById('chromaCanvas');
const ctx = canvas.getContext('2d');

let targetFPS = 30;
let lastFrameTime = 0;

// Update FPS display
fpsRange.addEventListener('input', (e) => {
    targetFPS = parseInt(e.target.value);
    fpsVal.innerText = targetFPS;
});

// Upload Video ke Cloudinary (Mendapatkan URL HTTPS Permanen)
videoInput.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    const cloudName = document.getElementById('cloudName').value.trim();
    const uploadPreset = document.getElementById('uploadPreset').value.trim();

    if (!file) return;

    // Jika user tidak mengisi kredensial Cloudinary, gunakan temporary FileReader
    if (!cloudName || !uploadPreset) {
        progressText.innerText = "Mode Lokal: Masukkan Cloud Name & Preset jika ingin link HTTPS publik untuk HP.";
        const localUrl = URL.createObjectURL(file);
        setVideoSource(localUrl);
        return;
    }

    progressText.innerText = "Mengunggah video ke Server Cloudinary... Harap tunggu.";

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', uploadPreset);

    try {
        const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/video/upload`, {
            method: 'POST',
            body: formData
        });

        const data = await res.json();
        if (data.secure_url) {
            progressText.innerText = "Upload Berhasil!";
            setVideoSource(data.secure_url);
        } else {
            progressText.innerText = "Gagal Upload. Cek Cloud Name / Preset Anda.";
        }
    } catch (err) {
        progressText.innerText = "Terjadi Kesalahan Upload.";
    }
});

function setVideoSource(url) {
    mainVideo.src = url;
    videoUrlInput.value = url;
    mainVideo.play();
    startFPSRender();
}

loopToggle.addEventListener('change', (e) => {
    mainVideo.loop = e.target.checked;
});

function copyLink() {
    if (!videoUrlInput.value) return;
    navigator.clipboard.writeText(videoUrlInput.value);
    alert('Link HTTPS Video Berhasil Di-copy! Bisa dibuka langsung di HP atau browser apa saja.');
}

// Background Removal Process (Chroma Key)
chromaToggle.addEventListener('change', (e) => {
    if (e.target.checked) {
        canvas.style.display = "block";
        mainVideo.style.display = "none";
    } else {
        canvas.style.display = "none";
        mainVideo.style.display = "block";
    }
});

function startFPSRender() {
    function render(currentTime) {
        requestAnimationFrame(render);

        const fpsInterval = 1000 / targetFPS;
        const delta = currentTime - lastFrameTime;

        if (delta > fpsInterval) {
            lastFrameTime = currentTime - (delta % fpsInterval);

            if (chromaToggle.checked && !mainVideo.paused && !mainVideo.ended) {
                canvas.width = mainVideo.videoWidth || 640;
                canvas.height = mainVideo.videoHeight || 360;
                
                ctx.drawImage(mainVideo, 0, 0, canvas.width, canvas.height);
                let frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
                let l = frame.data.length / 4;

                for (let i = 0; i < l; i++) {
                    let r = frame.data[i * 4 + 0];
                    let g = frame.data[i * 4 + 1];
                    let b = frame.data[i * 4 + 2];

                    if (g > 90 && r < 100 && b < 100) {
                        frame.data[i * 4 + 3] = 0; // Transparan
                    }
                }
                ctx.putImageData(frame, 0, 0);
            }
        }
    }
    requestAnimationFrame(render);
            }
