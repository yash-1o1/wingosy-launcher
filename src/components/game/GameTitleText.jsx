import Box from "@mui/material/Box";

export default function GameTitleText({ title }) {
  const parts = /^([^\s:][^:]*:)(\s+\S.*)$/s.exec(title ?? "");
  if (!parts) return title;

  const [, prefix, subtitle] = parts;
  return (
    <>
      <Box component="span" sx={{ display: "block", fontSize: "0.65em", fontWeight: 500 }}>
        {prefix}
      </Box>
      {subtitle}
    </>
  );
}
