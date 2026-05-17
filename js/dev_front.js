document.addEventListener("DOMContentLoaded", () => {
    const map = L.map('map').setView([-20.9043, 165.6180], 8);

    // Ajout du fond de carte
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    // l'affichage/suppression des marqueurs
    const markersLayer = L.layerGroup().addTo(map);
    
    //pour stocker les données
    let bornesData = [];
    let routingControl = null;

    //Récupération des données depuis API du gouv NC
    const apiUrl = "https://data.gouv.nc/api/explore/v2.1/catalog/datasets/bornes-de-recharge-pour-vehicules-electriques/records?limit=100";

    fetch(apiUrl)
        .then(response => response.json())
        .then(data => {
            console.log("Données reçues :", data.results);
            bornesData = data.results;
            displayMarkers(bornesData);
        })
        .catch(error => console.error("Erreur lors de la récupération des données :", error));
        
    //fonction pour afficher les marqueurs
function displayMarkers(bornes) {
    markersLayer.clearLayers();

    bornes.forEach(borne => {
        if (borne.geo_point_2d) {
            const lat = borne.geo_point_2d.lat;
            const lon = borne.geo_point_2d.lon;

            const marker = L.marker([lat, lon]);

            marker.on('click', () => {
                showDetails(borne);
            });

            markersLayer.addLayer(marker);
        }
    });
    
    console.log("Affichage terminé : " + bornes.length + " marqueurs ajoutés.");
}

// fonction pour afficher le panneau latéral
function showDetails(borne) {
    const panel = document.getElementById('details-panel');
    const content = document.getElementById('details-content');
    
    const nom = borne.nom_station || "Nom inconnu";
    const adresse = borne.adresse_station || "Adresse non précisée";
    const ville = borne.commune || "Ville non précisée";
    const operateur = borne.nom_operateur || "Opérateur inconnu";
    const nbPoints = borne.nb_points_charge || "Non précisé";
    const idStation = borne.id_station || "N/A";

    content.innerHTML = `
        <h3>${nom}</h3>
        <hr>
        <p><strong>Adresse :</strong> ${adresse}, ${ville}</p>
        <p><strong>Opérateur :</strong> ${operateur}</p>
        <p><strong>Points de charge :</strong> ${nbPoints}</p>
        <p><strong>Identifiant :</strong> <small>${idStation}</small></p>
    `;
    
    panel.classList.remove('hidden');
}

    //gestion de la fermeture du panneau
    document.getElementById('close-panel').addEventListener('click', () => {
        document.getElementById('details-panel').classList.add('hidden');
    });

    document.getElementById('search-input').addEventListener('input', (e) => {
        const searchText = e.target.value.toLowerCase();
        
        const filteredBornes = bornesData.filter(borne => {
            const nom = (borne.nom_de_la_station_de_recharge || "").toLowerCase();
            const ville = (borne.commune || "").toLowerCase();
            return nom.includes(searchText) || ville.includes(searchText);
        });

        displayMarkers(filteredBornes); 
    });

    document.getElementById('btn-itineraire').addEventListener('click', () => {
        //demande de loc
        if ("geolocation" in navigator) {
            navigator.geolocation.getCurrentPosition((position) => {
                const userLat = position.coords.latitude;
                const userLng = position.coords.longitude;
                const userLatLng = L.latLng(userLat, userLng);

            //borne la plus proche
            let bornePlusProche = null;
            let minDistance = Infinity;

            bornesData.forEach(borne => {
                if (borne.geo_point_2d) {
                    const borneLatLng = L.latLng(
                        borne.geo_point_2d.lat, 
                        borne.geo_point_2d.lon
                    );
                    const distance = userLatLng.distanceTo(borneLatLng); 
                    
                    if (distance < minDistance) {
                        minDistance = distance;
                        bornePlusProche = borneLatLng;
                    }
                }
            });

                if (bornePlusProche) {
                    if (routingControl) {
                        map.removeControl(routingControl);
                    }

                    routingControl = L.Routing.control({
                        waypoints: [
                            userLatLng,
                            bornePlusProche
                        ],
                        language: 'fr',
                        routeWhileDragging: true
                    }).addTo(map);
                }

            }, () => {
                alert("Impossible de récupérer votre position. Avez-vous autorisé la géolocalisation ?");
            });
        } else {
            alert("La géolocalisation n'est pas supportée par votre navigateur.");
        }
    });
});