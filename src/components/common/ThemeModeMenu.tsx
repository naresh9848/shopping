import { useState, type ReactNode } from 'react';
import { IconButton, ListItemIcon, Menu, MenuItem, Tooltip } from '@mui/material';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import SettingsBrightnessOutlinedIcon from '@mui/icons-material/SettingsBrightnessOutlined';
import CheckRoundedIcon from '@mui/icons-material/CheckRounded';
import { useThemeMode } from '@/theme/useThemeMode';
import type { ThemeMode } from '@/stores/themeStore';

const OPTIONS: { value: ThemeMode; label: string; icon: ReactNode }[] = [
  { value: 'system', label: 'System default', icon: <SettingsBrightnessOutlinedIcon fontSize="small" /> },
  { value: 'light', label: 'Light', icon: <LightModeOutlinedIcon fontSize="small" /> },
  { value: 'dark', label: 'Dark', icon: <DarkModeOutlinedIcon fontSize="small" /> },
];

const MODE_ICONS: Record<ThemeMode, ReactNode> = {
  system: <SettingsBrightnessOutlinedIcon />,
  light: <LightModeOutlinedIcon />,
  dark: <DarkModeOutlinedIcon />,
};

/** Light / Dark / System theme switcher. */
export default function ThemeModeMenu() {
  const { mode, setMode } = useThemeMode();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const currentLabel = OPTIONS.find((option) => option.value === mode)?.label ?? 'System default';

  return (
    <>
      <Tooltip title={`Theme: ${currentLabel}`}>
        <IconButton
          color="inherit"
          aria-label={`Theme: ${currentLabel}`}
          aria-haspopup="true"
          onClick={(event) => setAnchor(event.currentTarget)}
          data-testid="theme-mode-button"
        >
          {MODE_ICONS[mode]}
        </IconButton>
      </Tooltip>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { minWidth: 210, mt: 1 } } }}
      >
        {OPTIONS.map((option) => (
          <MenuItem
            key={option.value}
            selected={mode === option.value}
            sx={{ gap: 0.5 }}
            onClick={() => {
              setMode(option.value);
              setAnchor(null);
            }}
          >
            <ListItemIcon>{option.icon}</ListItemIcon>
            {option.label}
            {mode === option.value && (
              <CheckRoundedIcon fontSize="small" sx={{ ml: 'auto', color: 'primary.main' }} />
            )}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
