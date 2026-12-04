// CHANNEL TONE
// The colour of the Channel seal that just fired, so its Magic hit sigils match
// the seal (dark blue to red-black). Undefined for any other card: hits keep their element colours.
import { createContext } from 'react';

export const ChannelToneContext = createContext<string | undefined>(undefined);
