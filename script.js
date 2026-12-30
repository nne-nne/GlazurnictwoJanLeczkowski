let slideIndex = 1;
let slideInterval; // Variable to store the interval ID

showSlides(slideIndex);
startSlideShow(); // Start the auto-play

// Hidden slides are lazy, so fetch them once the page has loaded so they are ready before they appear
window.addEventListener("load", () => {
    document.querySelectorAll(".slide img[loading=lazy]").forEach(img => img.loading = "eager");
});

// Next/previous controls
function plusSlides(n) {
    showSlides(slideIndex += n);
    resetSlideShow(); // Reset the timer when user manually changes slide
}

// Main logic
function showSlides(n) {
    let i;
    let slides = document.getElementsByClassName("slide");

    // Reset to first slide if we go past the end
    if (n > slides.length) { slideIndex = 1 }

    // Reset to last slide if we go before the beginning
    if (n < 1) { slideIndex = slides.length }

    // Hide all slides
    for (i = 0; i < slides.length; i++) {
        slides[i].style.display = "none";
    }

    // Show the current slide
    slides[slideIndex - 1].style.display = "block";
}

function startSlideShow() {
    slideInterval = setInterval(() => {
        showSlides(slideIndex += 1);
    }, 5000);
}

function resetSlideShow() {
    clearInterval(slideInterval); // Stop the current timer
    startSlideShow(); // Start a new timer
}

// --- GALLERY ---
// The grid shows one cover per album; "#album-<id>" in the address shows that whole album.
const galleryGrid = document.getElementById("galleryGrid");
const galleryBack = document.getElementById("galleryBack");
const galleryBackBottom = document.getElementById("galleryBackBottom");
const modal = document.getElementById("lightboxModal");
const modalImg = document.getElementById("modalImage");
const closeBtn = document.getElementsByClassName("close")[0];
const lightboxArrows = document.querySelectorAll(".prev-lightbox, .next-lightbox");

let currentLightboxIndex = 0;
let imageUrls = []; // large versions of the photos in the open album

function photoUrl(albumId, name, size) {
    return `images/albums/${albumId}/${name}_${size}.jpg`;
}

function galleryTile(tag, src, alt) {
    const tile = document.createElement(tag);
    tile.className = "gallery-item";
    const img = document.createElement("img");
    img.src = src;
    img.alt = alt;
    img.loading = "lazy";
    img.decoding = "async";
    tile.appendChild(img);
    return tile;
}

function renderGallery() {
    const album = ALBUMS.find(a => location.hash === `#album-${a.id}`);
    modal.style.display = "none";
    galleryBack.hidden = !album;
    galleryBackBottom.hidden = !album;
    galleryGrid.replaceChildren();

    if (!album) {
        imageUrls = [];
        ALBUMS.forEach((a, index) => {
            const cover = a.photos.includes(COVERS[a.id]) ? COVERS[a.id] : a.photos[0];
            const tile = galleryTile("a", photoUrl(a.id, cover, "thumb"), `Realizacja glazurnicza ${index + 1} - Tczew i okolice`);
            tile.href = `#album-${a.id}`;
            tile.setAttribute("aria-label", `Otwórz album: realizacja ${index + 1}`);
            // The stacked "album" effect sits outside the tile, so the photo gets its own clipping frame
            tile.classList.add("album");
            const frame = document.createElement("span");
            frame.className = "album-cover";
            frame.appendChild(tile.firstChild);
            tile.appendChild(frame);
            galleryGrid.appendChild(tile);
        });
        return;
    }

    imageUrls = album.photos.map(name => photoUrl(album.id, name, "large"));
    album.photos.forEach((name, index) => {
        const tile = galleryTile("button", photoUrl(album.id, name, "thumb"), `Realizacja glazurnicza - zdjęcie ${index + 1} z ${album.photos.length}`);
        tile.type = "button";
        tile.addEventListener("click", () => openLightbox(index));
        galleryGrid.appendChild(tile);
    });
}

// Bring the top of the gallery just below the sticky header
function scrollToGallery() {
    const headerHeight = document.querySelector("header").offsetHeight;
    const top = document.getElementById("galeria").getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top - headerHeight, behavior: "instant" });
}

window.addEventListener("hashchange", () => {
    renderGallery();
    scrollToGallery();
});

renderGallery();
if (location.hash.startsWith("#album-")) {
    window.addEventListener("load", scrollToGallery);
}

// --- LIGHTBOX LOGIC ---
function showLightboxImage() {
    const count = imageUrls.length;
    modalImg.src = imageUrls[currentLightboxIndex];
    modalImg.alt = `Zdjęcie ${currentLightboxIndex + 1} z ${count}`;
    // Fetch the neighbours in advance so the arrows switch photos instantly
    [1, -1].forEach(step => {
        new Image().src = imageUrls[(currentLightboxIndex + step + count) % count];
    });
}

function openLightbox(index) {
    currentLightboxIndex = index;
    showLightboxImage();
    lightboxArrows.forEach(arrow => arrow.hidden = imageUrls.length < 2);
    modal.style.display = "block";
    closeBtn.focus();
}

function closeLightbox() {
    modal.style.display = "none";
}

// Change slide function
function changeLightboxSlide(n) {
    currentLightboxIndex = (currentLightboxIndex + n + imageUrls.length) % imageUrls.length;
    showLightboxImage();
}

closeBtn.onclick = closeLightbox;

// Close when clicking outside the image
modal.onclick = function (event) {
    if (event.target === modal) {
        closeLightbox();
    }
}

// Keyboard: Escape closes, arrows change the photo
document.addEventListener("keydown", event => {
    if (modal.style.display !== "block") return;
    if (event.key === "Escape") closeLightbox();
    else if (event.key === "ArrowLeft" && imageUrls.length > 1) changeLightboxSlide(-1);
    else if (event.key === "ArrowRight" && imageUrls.length > 1) changeLightboxSlide(1);
});
