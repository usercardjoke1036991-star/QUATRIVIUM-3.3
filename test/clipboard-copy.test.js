const { expect } = require('chai');
const fs = require('fs');
const path = require('path');

describe('Portapapeles de la app', function () {
  it('resuelve expo-clipboard y copiar no abre la hoja de compartir', function () {
    expect(require.resolve('expo-clipboard')).to.be.a('string');
    const source = fs.readFileSync(path.join(__dirname, '..', 'utils', 'copyText.ts'), 'utf8');
    expect(source).to.include("import * as Clipboard from 'expo-clipboard'");
    expect(source).to.include('Clipboard.setStringAsync');
    expect(source).to.not.include('Share.share');
    expect(source).to.not.include("require('expo-clipboard')");
  });
});
