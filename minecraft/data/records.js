// Put the matching MP3s in assets/audio to load the four records automatically.
const audioFiles = import.meta.glob("../assets/audio/*.mp3", {
  eager: true,
  query: "?url",
  import: "default",
});

export const records = [
  { file: "glimpse-of-us", title: "Glimpse of Us", artist: "Joji", color: "#96665f" },
  { file: "miracle", title: "Miracle", artist: "Benjamin Steer", color: "#557c83" },
  { file: "am-i-dreaming", title: "Am I Dreaming", artist: "Metro Boomin", color: "#6f628c" },
  {
    file: "unsweetened-lemonade",
    title: "Unsweetened Lemonade",
    artist: "Amélie Farren",
    color: "#a78745",
  },
].map((record) => ({ ...record, audio: audioFiles[`../assets/audio/${record.file}.mp3`] }));

export const interestsWallPosition = [5.9, 0, -10];
