import React, { useRef, useState } from "react";
import zlib from "pako";
import { unzip } from "unzipit";
import { storeGame } from "components/InfoTab/db";
import { Buffer } from "buffer";
import { Upload, FileJson } from "lucide-react";
import { Button } from "components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "components/ui/dialog";
import { LoadingBar } from "components/ui/loading-bar";
import { GameDecoder, Game, Chunk } from "custom_modules/GameFormat";

function decode(arr: ArrayBuffer) {
  return new GameDecoder(Buffer.from(zlib.inflate(arr))).decGame();
}

function FileImport({
  setFile,
  storedGames,
  setStoredGames,
}: {
  setFile: React.Dispatch<React.SetStateAction<Game.Data>>;
  storedGames: string[];
  setStoredGames: React.Dispatch<React.SetStateAction<string[]>>;
}) {
  const binInput = useRef<HTMLInputElement>(null);
  const jsonInput = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState<boolean>(false);

  return (
    <div className="flex w-full gap-2">
      <Dialog open={loading} onOpenChange={setLoading}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Loading</DialogTitle>
          </DialogHeader>
          <LoadingBar />
        </DialogContent>
      </Dialog>
      <Button
        variant="outline"
        className="flex-1"
        onClick={() => binInput.current?.click()}
      >
        <Upload />
        Import
        <input
          type="file"
          id="bin-input"
          ref={binInput}
          onChange={async () => {
            if (!binInput.current?.files) return;
            setLoading(true);
            if (binInput.current.files[0].name.endsWith(".zip")) {
              const zip = await unzip(binInput.current.files[0]);
              const entries = Object.values(zip.entries).filter(
                (e) => !e.name.includes("."),
              );
              for await (const entry of entries) {
                try {
                  const game = decode(await entry.arrayBuffer());
                  await storeGame(game);
                  if (!storedGames.includes(game.title)) {
                    storedGames.push(game.title);
                    setStoredGames(storedGames);
                  }
                } finally {
                }
              }
            } else {
              setFile(decode(await binInput.current?.files[0].arrayBuffer()));
            }
            setLoading(false);
          }}
          style={{ display: "none" }}
          accept={".fc,.bin,.zip"}
        />
      </Button>
      <Button
        variant="outline"
        size="icon"
        aria-label="Import JSON"
        onClick={() => jsonInput.current?.click()}
      >
        <FileJson />
        <input
          type="file"
          id="json-input"
          ref={jsonInput}
          onChange={async () => {
            if (jsonInput.current?.files) {
              const game: Game.Data = JSON.parse(
                await jsonInput.current?.files[0].text(),
              );
              const chunksMap = new Map<number, Chunk.Data>();
              game.chunks.forEach((chunk, index) => {
                // chunk.uuid = nanoid();
                if (chunk.parent) chunk.children = [];
                if (chunk.name) chunksMap.set(index + game.idOffset, chunk);
              });
              game.chunks.forEach((chunk) => {
                if (chunk.name || !chunk.parent) return;
                chunksMap.get(chunk.parent)?.children?.push({
                  uuid: chunk.uuid,
                  offset: chunk.offset ?? [0, 0, 0],
                  faces: chunk.faces,
                  blocks: chunk.blocks,
                  values: chunk.values,
                  wires: chunk.wires,
                });
              });
              game.chunks = [...chunksMap.values()];
              setFile(game);
            }
          }}
          style={{ display: "none" }}
          accept={".json"}
        />
      </Button>
    </div>
  );
}

export default FileImport;