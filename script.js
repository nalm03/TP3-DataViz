const width = 800;
const height = 600;

const svg = d3.select("#map")
    .attr("width", width)
    .attr("height", height);

// Projection cartographique
const projection = d3.geoConicConformal()
    .center([2.454071, 46.279229])
    .scale(2800)
    .translate([width / 2, height / 2]);

const path = d3.geoPath()
    .projection(projection);

// Échelle de couleurs
const color = d3.scaleSequential(d3.interpolateGreens);

// Info-bulle
const tooltip = d3.select("body")
    .append("div")
    .attr("class", "tooltip")
    .style("opacity", 0);

let anneeChoisie = "2009";

// Chargement et filtrage des données
d3.csv("data/mesDonnees.csv").then(function(data) {

    var cleanData = data.filter(function(row) {
        return row.L_TYP_REG_DECHET === "DEEE";
    });

    // Échelle chromatique dynamique
    color.domain(d3.extent(cleanData, function(row) {
        return parseFloat(row.TONNAGE_T.replace(",", "."));
    }));

    // Chargement du fond de carte
    d3.json("data/departements-version-simplifiee.geojson").then(function(json) {

        // Jointure des données pour toutes les années
        for (var j = 0; j < json.features.length; j++) {

            var codeDept = json.features[j].properties.code;

            json.features[j].properties.valeursParAnnee = {};

            var matches = cleanData.filter(function(row) {
                return row.C_DEPT === codeDept;
            });

            matches.forEach(function(row) {
                json.features[j].properties.valeursParAnnee[row.ANNEE] =
                    parseFloat(row.TONNAGE_T.replace(",", "."));
            });
        }

        // Fonction de mise à jour de la carte
        function drawMap(annee) {

            svg.selectAll("path")
                .data(json.features)
                .join("path")
                .attr("d", path)
                .attr("stroke", "white")
                .on("mouseover", function(event, d) {

                    var val = d.properties.valeursParAnnee[annee];

                    tooltip.style("opacity", 1)
                        .html("<strong>" + d.properties.nom + "</strong> : "
                            + (val != null ? val + " t" : "Non disponible"));
                })
                .on("mousemove", function(event) {
                    tooltip.style("left", (event.pageX + 10) + "px")
                        .style("top", (event.pageY - 15) + "px");
                })
                .on("mouseout", function() {
                    tooltip.style("opacity", 0);
                })
                .transition()
                .duration(400)
                .style("fill", function(d) {
                    var val = d.properties.valeursParAnnee[annee];
                    return val != null ? color(val) : "#eee";
                });
        }

        // Affichage initial de la carte
        drawMap(anneeChoisie);

        // Curseur temporel
        const annees = ["2009", "2011", "2013", "2015", "2017", "2019", "2021"];

        d3.select("#slider").on("input", function() {
            const annee = annees[this.value];
            d3.select("#annee-label").text(annee);
            drawMap(annee);
        });

    });
});