import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  BotDifficulty,
  ConnectFourGridId,
  GameSnapshot,
  GameType,
  PlayMode,
  PlayerMark,
  ScoreBoard,
  ScreenPhase,
  ThemeMode,
} from './game/types';
import { applyGameMove, createInitialGame, otherPlayer } from './game/rules';
import {
  type CareerStats,
  clearCareerStats,
  loadCareerStats,
  recordCareerOutcome,
  saveCareerStats,
} from './game/careerStats';
import { getBestTicTacToeMove } from './game/ticTacToeAi';
import { getBestConnectFourMove } from './game/connectFourAi';
import { useMultiplayerSocket } from './hooks/useMultiplayerSocket';
import { TitleScreen } from './components/TitleScreen';
import { GameArena } from './components/GameArena';
import { GameOverModal, PauseModal, WaitingRoomModal } from './components/MatchModals';
import { VictoryKissShower } from './components/VictoryKissShower';
import { TouchKissLayer } from './components/TouchKissLayer';
import {
  playDefeatTone,
  playDiscDrop,
  playDrawTone,
  playTilePlace,
  playVictoryChime,
  setSoundMuted,
} from './utils/sound';

function parseUrlParams(): { autostart: boolean; roomCode: string | null } {
  if (typeof window === 'undefined') return { autostart: false, roomCode: null };
  const params = new URLSearchParams(window.location.search);
  const autostart = params.get('autostart') === '1';
  const rawRoom = params.get('room');
  const roomCode = rawRoom ? rawRoom.trim().toUpperCase().slice(0, 6) : null;
  return { autostart, roomCode };
}

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem('volk_tg_theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage errors
  }
  return 'light';
}

export default function App() {
  const initialParams = parseUrlParams();

  // Light / Dark Mode Theme State
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);

  // Persistent Career Statistics (localStorage)
  const [careerStats, setCareerStats] = useState<CareerStats>(loadCareerStats);

  // Setup configuration
  const [gameType, setGameType] = useState<GameType>('tictactoe');
  const [connect4Grid, setConnect4Grid] = useState<ConnectFourGridId>('7x6');
  const [playMode, setPlayMode] = useState<PlayMode>(
    initialParams.roomCode ? 'online' : 'bot',
  );
  const [difficulty, setDifficulty] = useState<BotDifficulty>('god');
  const [humanStarts, setHumanStarts] = useState<boolean>(true);
  const [playerName, setPlayerName] = useState<string>('');
  const [joinCode, setJoinCode] = useState<string>(initialParams.roomCode ?? '');
  const [onlineAction, setOnlineAction] = useState<'create' | 'join'>(
    initialParams.roomCode ? 'join' : 'create',
  );

  // Local vs Bot state
  const [phase, setPhase] = useState<ScreenPhase>(
    initialParams.autostart && !initialParams.roomCode ? 'playing' : 'title',
  );
  const [localGame, setLocalGame] = useState<GameSnapshot>(() =>
    createInitialGame('tictactoe', 1, '7x6'),
  );
  const [localScores, setLocalScores] = useState<ScoreBoard>({
    p1: 0,
    p2: 0,
    draws: 0,
  });
  const [botThinking, setBotThinking] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);
  const [boardInspected, setBoardInspected] = useState<boolean>(false);
  const [showGameOverModal, setShowGameOverModal] = useState<boolean>(false);

  const botTimerRef = useRef<number | null>(null);
  const endModalTimerRef = useRef<number | null>(null);
  const prevOnlineMoveCountRef = useRef<number>(0);
  const prevOnlineWinnerRef = useRef<GameSnapshot['winner']>(null);

  const mp = useMultiplayerSocket();

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      window.localStorage.setItem('volk_tg_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const recordFinishedMatch = useCallback(
    (finishedGameType: GameType, winner: GameSnapshot['winner'], slot: PlayerMark) => {
      if (winner === null) return;
      const outcome = winner === 'draw' ? 'draw' : winner === slot ? 'win' : 'loss';
      setCareerStats((prev) => {
        const next = recordCareerOutcome(prev, finishedGameType, outcome);
        saveCareerStats(next);
        return next;
      });
    },
    [],
  );

  const handleResetCareerStats = useCallback(() => {
    setCareerStats(clearCareerStats());
  }, []);

  const clearTimers = useCallback(() => {
    if (botTimerRef.current !== null) {
      window.clearTimeout(botTimerRef.current);
      botTimerRef.current = null;
    }
    if (endModalTimerRef.current !== null) {
      window.clearTimeout(endModalTimerRef.current);
      endModalTimerRef.current = null;
    }
  }, []);

  // Derive active board, players, and screen phase for both Bot & Online modes
  const isOnlineActive = playMode === 'online' && mp.room !== null;
  const activeGame = isOnlineActive && mp.room ? mp.room.game : localGame;
  const activeScores = isOnlineActive && mp.room ? mp.room.scores : localScores;
  const mySlot: PlayerMark =
    isOnlineActive && mp.mySlot ? mp.mySlot : humanStarts ? 1 : 2;
  const botSlot: PlayerMark = otherPlayer(mySlot);

  const p1Name = isOnlineActive && mp.room
    ? mp.room.players[1]?.name ?? 'Player 1'
    : mySlot === 1
      ? 'You'
      : difficulty === 'god'
        ? 'God Bot'
        : difficulty === 'master'
          ? 'Master Bot'
          : 'Casual Bot';

  const p2Name = isOnlineActive && mp.room
    ? mp.room.players[2]?.name ?? 'Waiting…'
    : mySlot === 2
      ? 'You'
      : difficulty === 'god'
        ? 'God Bot'
        : difficulty === 'master'
          ? 'Master Bot'
          : 'Casual Bot';

  const effectivePhase: ScreenPhase = (() => {
    if (phase === 'paused') return 'paused';
    if (isOnlineActive && mp.room) {
      if (mp.room.status === 'waiting') return 'waiting';
      if (mp.room.status === 'gameover') return 'gameover';
      return 'playing';
    }
    return phase;
  })();

  // Sync document.body.dataset.state per game state machine spec
  useEffect(() => {
    const bodyState =
      effectivePhase === 'waiting' ? 'playing' : effectivePhase;
    document.body.dataset.state = bodyState;
  }, [effectivePhase]);

  // Sync Online Room transitions & audio feedback
  useEffect(() => {
    if (!isOnlineActive || !mp.room) {
      prevOnlineMoveCountRef.current = 0;
      prevOnlineWinnerRef.current = null;
      return;
    }

    const g = mp.room.game;
    if (g.moveCount > prevOnlineMoveCountRef.current && g.lastMove) {
      if (g.gameType === 'tictactoe') {
        playTilePlace(g.lastMove.player === 1);
      } else {
        playDiscDrop(g.lastMove.row);
      }
    }
    prevOnlineMoveCountRef.current = g.moveCount;

    if (g.winner !== null && prevOnlineWinnerRef.current === null) {
      setBoardInspected(false);
      recordFinishedMatch(g.gameType, g.winner, mySlot);
      if (g.winner === 'draw') playDrawTone();
      else if (g.winner === mySlot) playVictoryChime();
      else playDefeatTone();

      if (endModalTimerRef.current !== null) {
        window.clearTimeout(endModalTimerRef.current);
      }
      endModalTimerRef.current = window.setTimeout(() => {
        setShowGameOverModal(true);
      }, 520);
    } else if (g.winner === null && prevOnlineWinnerRef.current !== null) {
      setShowGameOverModal(false);
      setBoardInspected(false);
    }
    prevOnlineWinnerRef.current = g.winner;
  }, [isOnlineActive, mp.room, mySlot, recordFinishedMatch]);

  // Trigger Bot move whenever it is Bot's turn in local playing state
  useEffect(() => {
    if (playMode !== 'bot' || phase !== 'playing') return;
    if (localGame.winner !== null) return;
    if (localGame.currentTurn !== botSlot) return;

    setBotThinking(true);
    const delay = localGame.gameType === 'connect4' ? 300 : 260;

    botTimerRef.current = window.setTimeout(() => {
      const move =
        localGame.gameType === 'tictactoe'
          ? getBestTicTacToeMove(localGame.board, botSlot, difficulty)
          : getBestConnectFourMove(localGame.board, botSlot, difficulty);

      setBotThinking(false);
      if (!move) return;

      const res = applyGameMove(
        localGame,
        botSlot,
        localGame.gameType === 'tictactoe'
          ? { row: (move as { row: number; col: number }).row, col: move.col }
          : { col: move.col },
      );
      if (!res.valid || !res.next) return;

      if (res.next.lastMove) {
        if (res.next.gameType === 'tictactoe') {
          playTilePlace(res.next.lastMove.player === 1);
        } else {
          playDiscDrop(res.next.lastMove.row);
        }
      }

      setLocalGame(res.next);

      if (res.next.winner !== null) {
        const w = res.next.winner;
        setLocalScores((prev) => ({
          p1: prev.p1 + (w === 1 ? 1 : 0),
          p2: prev.p2 + (w === 2 ? 1 : 0),
          draws: prev.draws + (w === 'draw' ? 1 : 0),
        }));
        recordFinishedMatch(res.next.gameType, w, mySlot);
        setPhase('gameover');
        setBoardInspected(false);

        if (w === 'draw') playDrawTone();
        else if (w === mySlot) playVictoryChime();
        else playDefeatTone();

        endModalTimerRef.current = window.setTimeout(() => {
          setShowGameOverModal(true);
        }, 520);
      }
    }, delay);

    return () => {
      if (botTimerRef.current !== null) {
        window.clearTimeout(botTimerRef.current);
        botTimerRef.current = null;
      }
    };
  }, [botSlot, difficulty, localGame, mySlot, phase, playMode, recordFinishedMatch]);

  const startLocalBotMatch = useCallback(
    (
      targetGame: GameType = gameType,
      resetScores = false,
      targetGrid: ConnectFourGridId = connect4Grid,
    ) => {
      clearTimers();
      setBotThinking(false);
      setShowGameOverModal(false);
      setBoardInspected(false);
      setLocalGame(createInitialGame(targetGame, 1, targetGrid));
      if (resetScores) {
        setLocalScores({ p1: 0, p2: 0, draws: 0 });
      }
      setPhase('playing');
      document.body.dataset.state = 'playing';
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    },
    [clearTimers, connect4Grid, gameType],
  );

  const handleStartFromTitle = useCallback(() => {
    if (playMode === 'bot') {
      startLocalBotMatch(gameType, true, connect4Grid);
      return;
    }

    if (onlineAction === 'create') {
      mp.createRoom(gameType, playerName || 'Volk', connect4Grid);
    } else {
      mp.joinRoom(joinCode, playerName || 'Friend');
    }
  }, [connect4Grid, gameType, joinCode, mp, onlineAction, playMode, playerName, startLocalBotMatch]);

  const handleMakeMove = useCallback(
    (move: { row?: number; col: number }) => {
      if (isOnlineActive) {
        mp.sendMove(move);
        return;
      }
      if (phase !== 'playing' || botThinking) return;
      const res = applyGameMove(localGame, mySlot, move);
      if (!res.valid || !res.next) return;

      if (res.next.lastMove) {
        if (res.next.gameType === 'tictactoe') {
          playTilePlace(res.next.lastMove.player === 1);
        } else {
          playDiscDrop(res.next.lastMove.row);
        }
      }

      setLocalGame(res.next);

      if (res.next.winner !== null) {
        const w = res.next.winner;
        setLocalScores((prev) => ({
          p1: prev.p1 + (w === 1 ? 1 : 0),
          p2: prev.p2 + (w === 2 ? 1 : 0),
          draws: prev.draws + (w === 'draw' ? 1 : 0),
        }));
        recordFinishedMatch(res.next.gameType, w, mySlot);
        setPhase('gameover');
        setBoardInspected(false);

        if (w === 'draw') playDrawTone();
        else if (w === mySlot) playVictoryChime();
        else playDefeatTone();

        endModalTimerRef.current = window.setTimeout(() => {
          setShowGameOverModal(true);
        }, 520);
      }
    },
    [botThinking, isOnlineActive, localGame, mp, mySlot, phase, recordFinishedMatch],
  );

  const handleSwitchGame = useCallback(
    (nextType: GameType, nextGrid?: ConnectFourGridId) => {
      const resolvedGrid = nextGrid ?? connect4Grid;
      setGameType(nextType);
      if (nextGrid) setConnect4Grid(nextGrid);
      setShowGameOverModal(false);
      setBoardInspected(false);
      if (isOnlineActive) {
        mp.switchGame(nextType, resolvedGrid);
        if (phase === 'paused') setPhase('playing');
      } else {
        startLocalBotMatch(nextType, false, resolvedGrid);
      }
    },
    [connect4Grid, isOnlineActive, mp, phase, startLocalBotMatch],
  );

  const handleQuitToTitle = useCallback(() => {
    clearTimers();
    setBotThinking(false);
    setShowGameOverModal(false);
    setBoardInspected(false);
    if (isOnlineActive) {
      mp.leaveRoom();
    }
    setPhase('title');
    if (typeof window !== 'undefined' && window.location.search.includes('room=')) {
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [clearTimers, isOnlineActive, mp]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      setSoundMuted(next);
      return next;
    });
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        if (e.key === 'Enter' && effectivePhase === 'title') {
          e.preventDefault();
          handleStartFromTitle();
        }
        return;
      }

      if (effectivePhase === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleStartFromTitle();
        }
        return;
      }

      if (e.key === 'm' || e.key === 'M') {
        handleToggleMute();
        return;
      }

      if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (effectivePhase === 'playing') {
          setPhase('paused');
        } else if (effectivePhase === 'paused') {
          setPhase('playing');
        }
        return;
      }

      if ((e.key === 'r' || e.key === 'R') && playMode === 'bot' && effectivePhase !== 'waiting') {
        startLocalBotMatch(activeGame.gameType, false, activeGame.connect4Grid);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeGame.connect4Grid,
    activeGame.gameType,
    effectivePhase,
    handleStartFromTitle,
    handleToggleMute,
    playMode,
    startLocalBotMatch,
  ]);

  if (effectivePhase === 'title') {
    return (
      <>
        <TouchKissLayer />
        <TitleScreen
          gameType={gameType}
          onGameTypeChange={(next) => {
            setGameType(next);
            mp.clearError();
          }}
          connect4Grid={connect4Grid}
          onConnect4GridChange={(next) => {
            setConnect4Grid(next);
            mp.clearError();
          }}
          playMode={playMode}
          onPlayModeChange={(next) => {
            setPlayMode(next);
            mp.clearError();
          }}
          difficulty={difficulty}
          onDifficultyChange={setDifficulty}
          humanStarts={humanStarts}
          onHumanStartsChange={setHumanStarts}
          playerName={playerName}
          onPlayerNameChange={setPlayerName}
          joinCode={joinCode}
          onJoinCodeChange={(next) => {
            setJoinCode(next);
            mp.clearError();
          }}
          onlineAction={onlineAction}
          onOnlineActionChange={(next) => {
            setOnlineAction(next);
            mp.clearError();
          }}
          onlineError={mp.error}
          connecting={mp.connecting}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          careerStats={careerStats}
          onResetCareerStats={handleResetCareerStats}
          onStartMatch={handleStartFromTitle}
        />
      </>
    );
  }

  return (
    <>
      <GameArena
        game={activeGame}
        playMode={playMode}
        difficulty={difficulty}
        mySlot={mySlot}
        p1Name={p1Name}
        p2Name={p2Name}
        scores={activeScores}
        careerStats={careerStats}
        botThinking={botThinking}
        muted={muted}
        theme={theme}
        room={mp.room}
        boardInspected={boardInspected}
        onMakeMove={handleMakeMove}
        onToggleMute={handleToggleMute}
        onToggleTheme={handleToggleTheme}
        onOpenPause={() => setPhase('paused')}
        onQuickRestart={() =>
          startLocalBotMatch(activeGame.gameType, false, activeGame.connect4Grid)
        }
        onReopenGameOver={() => {
          setBoardInspected(false);
          setShowGameOverModal(true);
        }}
        onSwitchGame={handleSwitchGame}
        onResetCareerStats={handleResetCareerStats}
      />

      <VictoryKissShower
        active={activeGame.winner === 1 || activeGame.winner === 2}
        burstKey={activeScores.p1 + activeScores.p2 + activeGame.moveCount}
      />

      {effectivePhase === 'waiting' && mp.room && (
        <WaitingRoomModal
          room={mp.room}
          onSwitchGame={handleSwitchGame}
          onLeave={handleQuitToTitle}
        />
      )}

      {effectivePhase === 'paused' && (
        <PauseModal
          playMode={playMode}
          gameType={activeGame.gameType}
          connect4Grid={activeGame.connect4Grid}
          onResume={() => setPhase(activeGame.winner ? 'gameover' : 'playing')}
          onRestart={() =>
            startLocalBotMatch(activeGame.gameType, false, activeGame.connect4Grid)
          }
          onSwitchGame={handleSwitchGame}
          onQuitToTitle={handleQuitToTitle}
        />
      )}

      {effectivePhase === 'gameover' && showGameOverModal && !boardInspected && (
        <GameOverModal
          game={activeGame}
          playMode={playMode}
          mySlot={mySlot}
          p1Name={p1Name}
          p2Name={p2Name}
          scores={activeScores}
          careerStats={careerStats}
          room={mp.room}
          onPlayAgain={() => {
            if (isOnlineActive) {
              mp.requestRematch();
            } else {
              startLocalBotMatch(activeGame.gameType, false, activeGame.connect4Grid);
            }
          }}
          onSwitchGame={handleSwitchGame}
          onInspectBoard={() => {
            setBoardInspected(true);
            setShowGameOverModal(false);
          }}
          onQuitToTitle={handleQuitToTitle}
          onResetCareerStats={handleResetCareerStats}
        />
      )}
    </>
  );
}
