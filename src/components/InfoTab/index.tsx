import React, { useState, useEffect, useRef } from "react";
import { ChevronDown, ChevronUp, ExternalLink, Save, Trash2 } from "lucide-react";
import Area from "components/Area";
import { Button } from "components/ui/button";
import { LoadingButton } from "components/ui/loading-button";
import { Switch } from "components/ui/switch";
import { Game, newGame } from "custom_modules/GameFormat";
import FileImport from "components/FileImport";
import FileExport from "components/FileExport";
import ControlledTextField from "components/ControlledTextArea";
import { storeGame, loadGame, listGames, deleteGame } from "./db";

function sortGames(a: string, b: string) {
  return (
    ({ [a]: -1, [b]: 1 } as Record<string, number | undefined>)["New Game"] ??
    a.localeCompare(b)
  );
}

function InfoTab({
  game,
  setGame,
  scroll,
}: {
  game: Game.Data;
  setGame: React.Dispatch<React.SetStateAction<Game.Data>>;
  scroll: (top: boolean, bottom: boolean) => void;
}) {
  const [advanced, setAdvanced] = useState<boolean>(false);
  const [limitSize, setLimitSize] = useState<boolean>(true);
  const [storingGame, setStoringGame] = useState<boolean>(false);
  const [loadingGame, setLoadingGame] = useState<string | null>(null);
  const [storedGames, setStoredGames] = useState<string[]>([]);
  const stackRef = useRef<HTMLDivElement>(null);

  function updateTitle() {
    document.title = game.title ? `Editing ${game.title}` : "Fancade Editor";
  }

  function doScroll() {
    stackRef.current &&
      scroll(
        stackRef.current.scrollTop < 15,
        stackRef.current.scrollTop + 15 >
          stackRef.current.scrollHeight - stackRef.current.offsetHeight,
      );
  }

  useEffect(() => {
    async function awaitListGames() {
      const keys = await listGames();
      if (!keys.includes("New Game")) {
        keys.unshift("New Game");
        storeGame(newGame);
      }
      setStoredGames(keys);
    }
    awaitListGames();
  }, []);

  useEffect(updateTitle, [game]);
  useEffect(doScroll);

  return (
    <div
      className="flex h-full flex-col flex-nowrap gap-4 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      ref={stackRef}
      onScroll={() => doScroll()}
    >
      <Area className="pr-0">
        <div
          className="flex flex-col p-0 pr-6"
        >
          <div className="flex items-start gap-2">
            <div className="flex flex-1 flex-col gap-4">
              <div className="flex flex-wrap gap-4">
                <div className="min-w-[12rem] flex-1">
                  <ControlledTextField
                    label="Title"
                  value={game.title}
                  placeholder="New Game"
                  setValue={(value) => {
                    game.title = value as string;
                    setGame(game);
                    updateTitle();
                  }}
                  valueCheck={(event) => {
                    if (
                      new TextEncoder().encode(event.target.value as string)
                        .length > (limitSize ? 16 : 255)
                    )
                      return String.fromCharCode(
                        ...new TextEncoder()
                          .encode(event.target.value as string)
                          .slice(0, limitSize ? 16 : 255),
                      );
                    return event.target.value;
                  }}
                />
              </div>
              <div className="min-w-[12rem] flex-1">
                <ControlledTextField
                  label="Author"
                  value={game.author}
                  placeholder="Unknown Author"
                  setValue={(value) => {
                    game.author = value as string;
                    setGame(game);
                  }}
                  valueCheck={(event) => {
                    if (
                      new TextEncoder().encode(event.target.value as string)
                        .length > (limitSize ? 16 : 255)
                    )
                      return String.fromCharCode(
                        ...new TextEncoder()
                          .encode(event.target.value as string)
                          .slice(0, limitSize ? 16 : 255),
                      );
                    return event.target.value;
                  }}
                />
              </div>
              </div>
              <div className="min-w-[12rem] flex-1">
                <ControlledTextField
                  label="Description"
                  value={game.description}
                  placeholder="A Fancade game"
                  setValue={(value) => {
                    game.description = value as string;
                    setGame(game);
                  }}
                  valueCheck={(event) => {
                    if (
                      new TextEncoder().encode(event.target.value as string)
                        .length > (limitSize ? 132 : 255)
                    )
                      return String.fromCharCode(
                        ...new TextEncoder()
                          .encode(event.target.value as string)
                          .slice(0, limitSize ? 132 : 255),
                      );
                    return event.target.value;
                  }}
                  multiline
                  rows={4}
                />
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Toggle advanced"
              onClick={() => setAdvanced(!advanced)}
            >
              {advanced ? <ChevronUp /> : <ChevronDown />}
            </Button>
          </div>
          {advanced ? (
            <div className="flex flex-wrap gap-4 pt-4">
              <div className="min-w-[12rem] flex-1">
                <ControlledTextField
                  label="App Version"
                  value={game.appVersion}
                  type="number"
                  setValue={(value) => {
                    game.appVersion = parseInt(value as string);
                    setGame(game);
                  }}
                  valueCheck={(event) => {
                    const value = Math.min(
                      Math.max(parseInt(event.target.value), 0),
                      65535,
                    );
                    return `${value}`;
                  }}
                />
              </div>
              <div className="min-w-[12rem] flex-1">
                <ControlledTextField
                  label="ID Offset"
                  value={game.idOffset}
                  type="number"
                  setValue={(value) => {
                    game.idOffset = parseInt(value as string);
                    setGame(game);
                  }}
                  valueCheck={(event) => {
                    const value = Math.min(
                      Math.max(parseInt(event.target.value), 0),
                      65535,
                    );
                    return `${value}`;
                  }}
                />
              </div>
            </div>
          ) : null}
        </div>
      </Area>
      <Area>
        <label className="flex items-center gap-2 text-sm">
          <Switch
            checked={limitSize}
            onCheckedChange={(checked) => setLimitSize(checked)}
          />
          Limit input size
        </label>
      </Area>
      <Area>
        <div className="flex flex-row gap-2">
          <FileImport
            setFile={setGame}
            storedGames={storedGames}
            setStoredGames={setStoredGames}
          />
          <FileExport game={game} />
        </div>
      </Area>
      <Area>
        <div className="flex flex-col gap-0">
          <div className="flex flex-row">
            <LoadingButton
              variant="outline"
              loading={storingGame}
              className="flex-grow"
              onClick={() => {
                setStoringGame(true);
                storeGame(game).then(() => setStoringGame(false));
                if (!storedGames.includes(game.title)) {
                  storedGames.push(game.title);
                  setStoredGames(storedGames);
                }
              }}
            >
              <Save />
              Save
            </LoadingButton>
          </div>
          {storedGames.length ? (
            <div className="flex flex-wrap gap-2 pt-4">
              {storedGames.sort(sortGames).map((title, i) => (
                <div
                  key={i}
                  className="flex min-w-[45%] flex-grow items-stretch gap-1"
                >
                  <LoadingButton
                    variant="outline"
                    loading={loadingGame === title}
                    className="flex-grow whitespace-nowrap"
                    onClick={() => {
                      setLoadingGame(title);
                      loadGame(title).then((game) => {
                        setGame(game);
                        setLoadingGame(null);
                      });
                    }}
                  >
                    <ExternalLink />
                    Open {title}
                  </LoadingButton>
                  {title !== "New Game" ? (
                    <Button
                      variant="outline"
                      size="icon"
                      aria-label={`Delete ${title}`}
                      onClick={() => {
                        deleteGame(title);
                        setStoredGames(storedGames.filter((g) => g !== title));
                      }}
                    >
                      <Trash2 />
                    </Button>
                  ) : undefined}
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </Area>
    </div>
  );
}

export default InfoTab;