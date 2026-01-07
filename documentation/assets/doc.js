GAME_NAME = "Gradle Games Documentation";
UPDATE    = "03/20/2025";
IDE       = "Android Studio";

document.getElementById('game_name').innerHTML = GAME_NAME;
document.getElementById('ide').innerHTML = IDE;
document.getElementById('update').innerHTML = UPDATE;

window.onload = function() {
	const navLinks = document.querySelectorAll("a");
	navLinks.forEach(e => {
		e.addEventListener('click', function(e) {
			if(this.getAttribute("data")==null) return;
			e.preventDefault();
			window.scrollTo({
				top: `${document.getElementById(this.getAttribute("data")).offsetTop}`,
				behavior: "smooth"
			})
		})
	});
	window.onscroll = function() {
		// Activating header links on scrolling
		document.querySelectorAll("section").forEach(function(e) {
			if (window.scrollY > e.offsetTop - 1) {
				let activatedLink = document.querySelector(`a[data= ${e.getAttribute("id")}]`) || document.querySelector("a[data='p1']")
				navLinks.forEach(e => e.classList.remove("active"));
				activatedLink.classList.add("active");
			}
		});
	};
};