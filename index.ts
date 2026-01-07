import 'react-native-get-random-values';
import { Buffer } from 'buffer';
import process from 'process';
import { registerRootComponent } from 'expo';
import App from './App';

// Polyfill globals for Solana web3.js
if (typeof global !== 'undefined') {
  global.Buffer = Buffer;
  global.process = process;
}

registerRootComponent(App);







