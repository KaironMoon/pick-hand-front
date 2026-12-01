import { Box } from "@mui/material";

const checkboxSx = {
  appearance: "none", margin: 0, width: 14, height: 14, flexShrink: 0,
  border: "2px solid #484d53", borderRadius: "2px", backgroundColor: "#0b0e12",
  display: "inline-grid", placeItems: "center", cursor: "pointer",
  "&:checked": { backgroundColor: "#1565c0", borderColor: "#64b5f6" },
  "&:checked::after": {
    content: '""', width: 4, height: 7, border: "solid #fff",
    borderWidth: "0 2px 2px 0", transform: "translateY(-1px) rotate(45deg)",
  },
  "&:disabled": { opacity: 0.5, cursor: "default" },
  "&:focus-visible": { outline: "2px solid #90caf9", outlineOffset: 2 },
  "@media (forced-colors: active)": { appearance: "auto" },
};

export default function GhControlCheckbox(props) {
  return <Box component="input" type="checkbox" {...props} sx={checkboxSx} />;
}
