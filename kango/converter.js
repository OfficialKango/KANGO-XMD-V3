const ffmpeg = require("fluent-ffmpeg");
const fs = require("fs");
const path = require("path");
const os = require("os");

const colorSequence = [
  "black", "red", "blue", "green", "yellow", "purple", "orange", "pink", "teal", "brown",
  "gray", "white", "cyan", "magenta", "lime", "navy", "maroon", "olive", "silver", "aqua",
  "indigo", "gold", "coral", "turquoise", "lavender", "chocolate", "crimson", "plum", "beige", "salmon"
];
let currentColorIndex = 0;

function runConversion(buffer, format, outputExtension, configure) {
  return new Promise(async (resolve, reject) => {
    let workDir;
    try {
      workDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), "kango-convert-"));
      const inputFile = path.join(workDir, `input.${format}`);
      const outputFile = path.join(workDir, `output.${outputExtension}`);
      await fs.promises.writeFile(inputFile, buffer);
      const cleanup = async () => fs.promises.rm(workDir, { recursive: true, force: true }).catch(err => console.error("Converter temp cleanup failed:", err));

      const command = ffmpeg();
      configure(command, inputFile, outputFile);
      command
        .on("end", async () => {
          try {
            const data = await fs.promises.readFile(outputFile);
            // Keep the unique work directory until the caller has sent the media.
            resolve({ data, delete: cleanup });
          } catch (error) {
            await cleanup();
            reject(error);
          }
        })
        .on("error", async error => {
          console.error("FFmpeg conversion error:", error);
          await cleanup();
          reject(error);
        })
        .save(outputFile);
    } catch (error) {
      if (workDir) await fs.promises.rm(workDir, { recursive: true, force: true }).catch(() => {});
      reject(error);
    }
  });
}

function audioToVideo(buffer, format = "mp3") {
  return runConversion(buffer, format, "mp4", (command, inputFile) => {
    const color = colorSequence[currentColorIndex];
    currentColorIndex = (currentColorIndex + 1) % colorSequence.length;
    command
      .input(`color=${color}:s=512x512:d=30`)
      .inputFormat("lavfi")
      .input(inputFile)
      .complexFilter([
        "[0:v]scale=512:512,setsar=1[v]",
        "[1:a]aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo[a]"
      ])
      .map("[v]").map("[a]")
      .videoCodec("libx264").audioCodec("aac")
      .outputOptions("-shortest");
  });
}

function toMp3(buffer, format = "mp4") {
  return runConversion(buffer, format, "mp3", (command, inputFile) => {
    command.input(inputFile).audioCodec("libmp3lame").audioBitrate("128k").outputOptions("-vn");
  });
}

module.exports = { audioToVideo, toMp3 };
