
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft, Gamepad2, RotateCcw, Trophy,
  Sun, Moon, X, Circle, Play
} from "lucide-react";

const games = [
  { id: "tic", name: "Tic-Tac-Toe", description: "Challenge yourself or a friend.", emoji: "⭕" },
  { id: "snake", name: "Snake", description: "Eat food and grow your snake.", emoji: "🐍" },
  { id: "memory", name: "Memory Cards", description: "Find matching card pairs.", emoji: "🧠" },
  { id: "rps", name: "Rock Paper Scissors", description: "Beat the computer.", emoji: "✊" },
];

function TicTacToe() {
  const [board, setBoard] = useState(Array(9).fill(""));
  const [turn, setTurn] = useState("X");

  const winner = (() => {
    const lines = [
      [0,1,2], [3,4,5], [6,7,8],
      [0,3,6], [1,4,7], [2,5,8],
      [0,4,8], [2,4,6]
    ];
    return lines.map(([a,b,c]) =>
      board[a] && board[a] === board[b] && board[a] === board[c]
        ? board[a] : null
    ).find(Boolean);
  })();

  const draw = !winner && board.every(Boolean);

  const play = (index) => {
    if (board[index] || winner || draw) return;
    const next = [...board];
    next[index] = turn;
    setBoard(next);
    setTurn(turn === "X" ? "O" : "X");
  };

  return (
    <div className="text-center">
      <h3 className="text-xl font-bold mb-2">Tic-Tac-Toe</h3>
      <p className="text-slate-500 mb-5">
        {winner ? `${winner} wins!` : draw ? "It's a draw!" : `Player ${turn}'s turn`}
      </p>
      <div className="grid grid-cols-3 gap-2 max-w-xs mx-auto">
        {board.map((cell, i) => (
          <button key={i} onClick={() => play(i)}
            className="aspect-square rounded-xl bg-slate-100 dark:bg-slate-800 text-4xl font-bold text-blue-600 hover:bg-blue-100 dark:hover:bg-slate-700">
            {cell}
          </button>
        ))}
      </div>
      <button onClick={() => { setBoard(Array(9).fill("")); setTurn("X"); }}
        className="mt-6 px-5 py-3 rounded-xl bg-blue-600 text-white">
        <RotateCcw size={17} className="inline mr-2" />Restart
      </button>
    </div>
  );
}

function Snake() {
  const initial = [{ x: 8, y: 8 }];
  const [snake, setSnake] = useState(initial);
  const [food, setFood] = useState({ x: 4, y: 4 });
  const [direction, setDirection] = useState({ x: 1, y: 0 });
  const [running, setRunning] = useState(false);
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);

  const reset = () => {
    setSnake(initial);
    setFood({ x: 4, y: 4 });
    setDirection({ x: 1, y: 0 });
    setScore(0);
    setOver(false);
    setRunning(true);
  };

  useEffect(() => {
    const handleKey = (e) => {
      const keys = {
        ArrowUp: { x: 0, y: -1 },
        ArrowDown: { x: 0, y: 1 },
        ArrowLeft: { x: -1, y: 0 },
        ArrowRight: { x: 1, y: 0 },
      };
      const next = keys[e.key];
      if (next) {
        e.preventDefault();
        setDirection((current) =>
          next.x === -current.x && next.y === -current.y
            ? current : next
        );
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  useEffect(() => {
    if (!running || over) return;

    const timer = setInterval(() => {
      setSnake((current) => {
        const head = {
          x: current[0].x + direction.x,
          y: current[0].y + direction.y
        };

        if (
          head.x < 0 || head.x >= 16 ||
          head.y < 0 || head.y >= 16 ||
          current.some(part => part.x === head.x && part.y === head.y)
        ) {
          setOver(true);
          setRunning(false);
          return current;
        }

        const ate = head.x === food.x && head.y === food.y;
        const next = [head, ...current];
        if (!ate) next.pop();
        else {
          setScore(s => s + 10);
          setFood({
            x: Math.floor(Math.random() * 16),
            y: Math.floor(Math.random() * 16)
          });
        }
        return next;
      });
    }, 160);

    return () => clearInterval(timer);
  }, [running, over, direction, food]);

  return (
    <div className="text-center">
      <h3 className="text-xl font-bold mb-2">Snake Game</h3>
      <p className="text-slate-500 mb-3">Score: {score}</p>
      <div className="grid grid-cols-16 gap-0.5 w-full max-w-sm aspect-square mx-auto bg-slate-200 dark:bg-slate-700 p-1 rounded-lg"
        style={{ gridTemplateColumns: "repeat(16, minmax(0, 1fr))" }}>
        {Array.from({ length: 256 }, (_, i) => {
          const x = i % 16;
          const y = Math.floor(i / 16);
          const isSnake = snake.some(p => p.x === x && p.y === y);
          const isFood = food.x === x && food.y === y;
          return (
            <div key={i} className={`rounded-sm ${
              isSnake ? "bg-green-600" :
              isFood ? "bg-red-500" : "bg-white dark:bg-slate-900"
            }`} />
          );
        })}
      </div>
      <p className="text-sm text-slate-500 mt-3">
        Use your keyboard arrow keys.
      </p>
      {over && <p className="text-red-500 font-semibold mt-2">Game Over!</p>}
      <button onClick={reset} className="mt-4 px-5 py-3 rounded-xl bg-blue-600 text-white">
        {over ? "Play Again" : "Start / Restart"}
      </button>
    </div>
  );
}

function Memory() {
  const symbols = ["🍎", "🚀", "🎮", "🌟", "🐱", "⚽"];
  const [cards, setCards] = useState(() =>
    [...symbols, ...symbols].sort(() => Math.random() - 0.5)
      .map((value, id) => ({ id, value }))
  );
  const [opened, setOpened] = useState([]);
  const [matched, setMatched] = useState([]);
  const [moves, setMoves] = useState(0);

  useEffect(() => {
    if (opened.length !== 2) return;
    const [a, b] = opened;
    if (cards[a].value === cards[b].value) {
      setMatched(old => [...old, a, b]);
      setOpened([]);
    } else {
      const timer = setTimeout(() => setOpened([]), 800);
      return () => clearTimeout(timer);
    }
  }, [opened, cards]);

  const flip = (i) => {
    if (opened.length === 2 || opened.includes(i) || matched.includes(i)) return;
    setOpened(old => [...old, i]);
    setMoves(m => m + 1);
  };

  const restart = () => {
    setCards([...symbols, ...symbols].sort(() => Math.random() - 0.5)
      .map((value, id) => ({ id, value })));
    setOpened([]);
    setMatched([]);
    setMoves(0);
  };

  return (
    <div className="text-center">
      <h3 className="text-xl font-bold mb-2">Memory Cards</h3>
      <p className="text-slate-500 mb-5">Moves: {moves} · Matches: {matched.length / 2}/6</p>
      <div className="grid grid-cols-4 gap-3 max-w-sm mx-auto">
        {cards.map((card, i) => (
          <button key={card.id} onClick={() => flip(i)}
            className="aspect-square rounded-xl bg-blue-600 text-3xl">
            {opened.includes(i) || matched.includes(i) ? card.value : "❔"}
          </button>
        ))}
      </div>
      {matched.length === 12 && <p className="text-green-600 font-bold mt-4">You won! 🎉</p>}
      <button onClick={restart} className="mt-5 px-5 py-3 rounded-xl bg-blue-600 text-white">
        <RotateCcw size={17} className="inline mr-2" />Restart
      </button>
    </div>
  );
}

function RockPaperScissors() {
  const choices = ["✊", "✋", "✌️"];
  const [player, setPlayer] = useState("");
  const [computer, setComputer] = useState("");
  const [result, setResult] = useState("Choose your move!");
  const [score, setScore] = useState({ wins: 0, losses: 0, draws: 0 });

  const play = (choice) => {
    const cpu = choices[Math.floor(Math.random() * 3)];
    setPlayer(choice);
    setComputer(cpu);

    if (choice === cpu) {
      setResult("It's a draw!");
      setScore(s => ({ ...s, draws: s.draws + 1 }));
    } else if (
      (choice === "✊" && cpu === "✌️") ||
      (choice === "✋" && cpu === "✊") ||
      (choice === "✌️" && cpu === "✋")
    ) {
      setResult("You win! 🎉");
      setScore(s => ({ ...s, wins: s.wins + 1 }));
    } else {
      setResult("Computer wins!");
      setScore(s => ({ ...s, losses: s.losses + 1 }));
    }
  };

  return (
    <div className="text-center">
      <h3 className="text-xl font-bold mb-3">Rock Paper Scissors</h3>
      <p className="text-slate-500 mb-5">
        Wins: {score.wins} · Losses: {score.losses} · Draws: {score.draws}
      </p>
      <div className="flex justify-center gap-5 text-5xl mb-6">
        <div>{player || "❔"}<p className="text-xs mt-2">You</p></div>
        <div>{computer || "❔"}<p className="text-xs mt-2">Computer</p></div>
      </div>
      <h4 className="font-bold text-lg mb-5">{result}</h4>
      <div className="flex justify-center gap-3">
        {choices.map(choice => (
          <button key={choice} onClick={() => play(choice)}
            className="text-3xl p-4 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-100 dark:hover:bg-slate-700">
            {choice}
          </button>
        ))}
      </div>
      <button onClick={() => {
        setPlayer(""); setComputer(""); setResult("Choose your move!");
        setScore({ wins: 0, losses: 0, draws: 0 });
      }} className="mt-5 text-sm text-blue-600">Reset score</button>
    </div>
  );
}

export default function Games() {
  const navigate = useNavigate();
  const [selected, setSelected] = useState("");
  const [dark, setDark] = useState(
    localStorage.getItem("classhub_theme") === "dark"
  );

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("classhub_theme", next ? "dark" : "light");
  };

  const components = {
    tic: TicTacToe,
    snake: Snake,
    memory: Memory,
    rps: RockPaperScissors
  };

  const ActiveGame = components[selected];

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-800 dark:text-white">
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-5 py-4">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <button onClick={() => selected ? setSelected("") : navigate("/dashboard")}
              className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
              <ArrowLeft size={21} />
            </button>
            <Gamepad2 className="text-blue-600" size={25} />
            <h1 className="text-xl font-bold">ClassHub Games</h1>
          </div>
          <button onClick={toggleTheme} className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800">
            {dark ? <Sun size={20} /> : <Moon size={20} />}
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 py-10">
        {!selected ? (
          <>
            <div className="mb-8">
              <h2 className="text-3xl font-bold">Take a Break! 🎮</h2>
              <p className="text-slate-500 mt-2">Choose a game and enjoy some fun.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {games.map(game => (
                <button key={game.id} onClick={() => setSelected(game.id)}
                  className="text-left p-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:shadow-lg hover:-translate-y-1 transition">
                  <div className="text-4xl mb-5">{game.emoji}</div>
                  <h3 className="text-xl font-bold">{game.name}</h3>
                  <p className="text-slate-500 mt-2">{game.description}</p>
                  <span className="inline-flex items-center gap-2 text-blue-600 font-semibold mt-5">
                    <Play size={17} /> Play Game
                  </span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="max-w-xl mx-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-9">
            <ActiveGame />
          </div>
        )}
      </main>
    </div>
  );
}
