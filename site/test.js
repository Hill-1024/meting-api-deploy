const examples = [
  { server: "netease", type: "playlist", id: "6907557348", list: true },
  { server: "netease", type: "song", id: "473403185" },
  { server: "netease", type: "artist", id: "12441107", list: true },
  { server: "netease", type: "search", id: "KN33S0XXX", list: true },
  { server: "tencent", type: "playlist", id: "7326220405", list: true },
  { server: "tencent", type: "song", id: "002Rnpvi058Qdm" },
];

const labels = {
  netease: "网易云",
  tencent: "QQ 音乐",
  playlist: "歌单",
  song: "单曲",
  artist: "歌手",
  search: "搜索",
};

const secret = window.METING_TOKEN || "token";

const hmacSha1 = async (key, text) => {
  const encoder = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(key),
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"],
  );
  return new Uint8Array(await crypto.subtle.sign("HMAC", cryptoKey, encoder.encode(text)))
    .reduce((hex, b) => hex + b.toString(16).padStart(2, "0"), "");
};

const resolve = async (server, type, id) => {
  const params = new URLSearchParams({ server, type, id });
  if (["url", "lrc", "pic"].includes(type)) {
    params.set("auth", await hmacSha1(secret, `${server}${type}${id}`));
  }
  return `/api?${params.toString()}`;
};

const createPlayer = async ({ server, type, id, list }) => {
  const section = document.createElement("section");
  section.className = "player";
  const heading = document.createElement("h2");
  heading.textContent = `${labels[server] || server} · ${labels[type] || type}`;
  const container = document.createElement("div");
  section.append(heading, container);
  document.getElementById("players").append(section);

  const url = await resolve(server, type, id);
  let data;
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
    data = await response.json();
  } catch (error) {
    container.innerHTML = `<p class="hint">加载失败：${error.message}</p>`;
    return;
  }

  const tracks = (Array.isArray(data) ? data : [data]).filter((track) => track && track.url).map((track) => ({
    name: track.title,
    artist: track.author,
    url: track.url,
    cover: track.pic,
    lrc: track.lrc,
  }));

  if (!tracks.length) {
    container.innerHTML = '<p class="hint">没有返回可播放的曲目。</p>';
    return;
  }

  new APlayer({
    container,
    audio: tracks,
    listFolded: Boolean(list),
    listMaxHeight: "260px",
    theme: getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#2f6b4f",
  });
};

for (const example of examples) createPlayer(example);
