// Inisialisasi Firebase (Sesuai file index(6).html lu)
const db = firebase.firestore();

// Fungsi untuk menampilkan produk
function loadProducts() {
    db.collection("products").get().then((querySnapshot) => {
        const grid = document.querySelector('.product-grid');
        querySnapshot.forEach((doc) => {
            const data = doc.data();
            grid.innerHTML += `<div class="product-card">${data.name} - ${data.price}</div>`;
        });
    });
}

// Fungsi khusus Fitur QR
function processPayment() {
    console.log("User scan QR, bayar, lalu konfirmasi bot!");
}

// Jalankan fungsi saat web dibuka
window.onload = () => {
    loadProducts();
};
