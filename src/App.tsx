import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "components/ui/tabs";
import { LoadingBar } from "components/ui/loading-bar";
import InfoTab from "components/InfoTab";
import { Game, GameDecoder, emptyGame } from "custom_modules/GameFormat";
import ChunksTab from "components/ChunksTab";
import DragAndDrop from "components/DragAndDrop";
import ScriptTab from "components/ScriptTab";
import { unzip } from "unzipit";
import zlib from "pako";
import { storeGame } from "components/InfoTab/db";
import { Buffer } from "buffer";
import { cn } from "lib/utils";

type ScrollState = { top: boolean; bottom: boolean };

function ScrollShadows({ scroll }: { scroll: ScrollState }) {
  return (
    <>
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-[99999] h-6 bg-gradient-to-t from-transparent to-[#1f1f1f]/90 transition-opacity duration-200"
        style={{ opacity: scroll.top ? 0 : 1 }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[99999] h-6 bg-gradient-to-b from-[#1f1f1f]/90 to-transparent transition-opacity duration-200"
        style={{ opacity: scroll.bottom ? 0 : 1 }}
      />
    </>
  );
}

function App() {
  const [tab, setTab] = useState<"0" | "1" | "2">("0");
  const [file, setFile] = useState<Game.Data>(emptyGame);
  const [scroll, setScroll] = useState<ScrollState>({
    top: false,
    bottom: false,
  });
  const [loadingZip, setLoadingZip] = useState<boolean>(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.addEventListener("message", (message) => {
        setLoadingZip(true);
        (message.data.files as File[]).forEach(async (file, index, array) => {
          const zip = await unzip(file);
          const entries = Object.values(zip.entries).filter(
            (e) => !e.name.includes("."),
          );
          for await (const entry of entries) {
            try {
              const game = new GameDecoder(
                Buffer.from(zlib.inflate(await entry.arrayBuffer())),
              ).decGame();
              await storeGame(game);
            } finally {
            }
          }
          if (index + 1 === array.length) {
            window.location.reload();
            setLoadingZip(false);
          }
        });
      });
    }
  }, []);

  const handleTabChange = (value: string) => {
    setTab(value as "0" | "1" | "2");
    if (value === "2") {
      setScroll({ top: true, bottom: true });
    }
  };

  return (
    <div className="App fixed inset-0 m-auto flex max-w-[800px] flex-col p-4 text-center font-sans text-[#e3e3e3]">
      <Dialog open={loadingZip} onOpenChange={setLoadingZip}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Loading</DialogTitle>
          </DialogHeader>
          <LoadingBar className="h-2" />
        </DialogContent>
      </Dialog>
      <Tabs
        value={tab}
        onValueChange={handleTabChange}
        className="flex w-full flex-1 flex-col"
      >
        <TabsList className="h-14 w-full rounded-full bg-area p-1">
          <TabsTrigger
            value="0"
            className="h-12 flex-1 rounded-full text-base font-medium"
          >
            Info
          </TabsTrigger>
          <TabsTrigger
            value="1"
            className="h-12 flex-1 rounded-full text-base font-medium"
          >
            Chunks
          </TabsTrigger>
          <TabsTrigger
            value="2"
            className="h-12 flex-1 rounded-full text-base font-medium"
          >
            Scripting
          </TabsTrigger>
        </TabsList>

        <div className="relative mt-2 h-[calc(100vh-115px)] w-full">
          <TabsContent
            forceMount
            value="0"
            className={cn(
              "mt-0 h-full overflow-hidden rounded-lg",
              tab !== "0" && "hidden",
            )}
          >
            <InfoTab
              game={file}
              setGame={setFile}
              scroll={(top: boolean, bottom: boolean) =>
                setScroll({ top, bottom })
              }
            />
          </TabsContent>
          <TabsContent
            forceMount
            value="1"
            className={cn(
              "mt-0 h-full overflow-hidden rounded-lg",
              tab !== "1" && "hidden",
            )}
          >
            <ChunksTab
              game={file}
              setGame={setFile}
              scroll={(top: boolean, bottom: boolean) =>
                setScroll({ top, bottom })
              }
            />
          </TabsContent>
          <TabsContent
            forceMount
            value="2"
            className={cn(
              "mt-0 h-full overflow-visible rounded-lg border-2 border-[#28292a]",
              tab !== "2" && "hidden",
            )}
          >
            <ScriptTab game={file} setGame={setFile} />
          </TabsContent>
          <ScrollShadows scroll={scroll} />
        </div>
      </Tabs>
      <DragAndDrop setFile={setFile} />
    </div>
  );
}

export default App;