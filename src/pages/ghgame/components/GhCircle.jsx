import { Box } from "@mui/material";

export const CELL_BG = {
  hit: "#00e676",
  miss: "#ffeb3b",
};

export const GhCircle = ({ type, filled = true, size = 24, label, ringColor }) => {
  const colors = { P: "#1565c0", B: "#f44336" };
  const display = label != null ? label : type;
  return (
    <Box
      sx={{
        width: size, height: size, borderRadius: "50%",
        backgroundColor: filled ? colors[type] : "#fff",
        border: ringColor ? "2px solid" : "1px solid", borderColor: ringColor || colors[type],
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: label != null ? size * 0.4 : size * 0.5,
        fontWeight: "bold", color: filled ? "#fff" : colors[type],
      }}
    >{display}</Box>
  );
};
