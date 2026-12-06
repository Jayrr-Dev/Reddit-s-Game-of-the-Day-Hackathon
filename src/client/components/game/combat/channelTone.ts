// CHANNEL TONE
// The turns the Channel seal that just fired had charged, so its Magic hit sigils match
// the seal: its colour (dark blue to red-black) and its size. Undefined for any other card.
import { createContext } from 'react';

export const ChannelHeatContext = createContext<number | undefined>(undefined);
