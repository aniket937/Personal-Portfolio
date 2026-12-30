// Cover first. All paths are relative to /public/Achievements.
const album = (folder: string, ...names: string[]) =>
  names.map((n) => "/Achievements/" + folder + "/" + n);
export const memories = [
  {
    event: "Raisoni Tech Hackathon",
    rank: "1st Rank",
    year: "2026",
    place: "Nagpur",
    institution: "",
    description:
      "Our team took first place at the Raisoni Tech Hackathon in Nagpur. These photographs follow us from our table at the venue to the moment we collected the winner’s cheque.",
    certificate: "1Q6QuxgZ-maGQzk09uL5tu1UlyBdS_Tcl",
    photos: album(
      "rth",
      "IMG_20260308_122118.jpg.jpeg",
      "IMG_20260308_110706.jpg.jpeg",
      "IMG_20260308_123733.jpg.jpeg",
      "20260308_120905.jpg",
    ),
  },
  {
    event: "Smart India Hackathon",
    rank: "National Grand Finalist · Top 7 Nationwide",
    year: "December 2025",
    place: "Belagavi",
    institution: "Visvesvaraya Technological University",
    description:
      "I led Team Concordia in building Nivaranam. We used computer vision to identify potholes, cracks, garbage and waterlogging in citizens’ photos, helping local authorities sort and manage reports.",
    certificate: "1cRsdIFANZPP6Q8DvtikoiRJhNWfss_jT",
    photos: album(
      "SIH",
      "IMG_20251209_194347.jpg",
      "IMG_20251208_210342.jpg",
      "IMG_20251209_192621.jpg",
      "IMG_20251209_192854.jpg",
      "IMG_20251209_194553.jpg",
    ),
  },
  {
    event: "Intellify 4.0",
    rank: "Top 5 among 600+ teams",
    year: "2026",
    place: "Rajkot",
    institution: "Marwadi University",
    description:
      "Our team finished in the top five at Intellify 4.0. The photos capture our workspace and the people I shared the competition with at Marwadi University.",
    certificate: "1PsD3G7qiQFyVWhW8J06R7NtkP9-6pdp-",
    photos: album(
      "Intellify",
      "IMG_20260815_175508.jpg.jpeg",
      "IMG_20260815_113551.jpg.jpeg",
      "IMG_20260815_112345.jpg.jpeg",
      "IMG_20260815_213520.jpg.jpeg",
    ),
  },
  {
    event: "Query Clash",
    rank: "3rd Rank",
    year: "",
    place: "Nagpur",
    institution: "St. Vincent Pallotti College of Engineering and Technology",
    description:
      "I placed third in Query Clash at my college. This photograph captures the certificate presentation with the other participants and faculty.",
    certificate: "1FH0DJL8uDpRfpAMMQjgv5O63J9nqWsxd",
    photos: album("Query Clash", "1760202937505.jpg"),
  },
];
export const number = (i: number) => String(i + 1).padStart(2, "0");
