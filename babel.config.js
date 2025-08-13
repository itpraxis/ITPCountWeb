// babel.config.js
module.exports = function (api) {
  api.cache(true);

  return {
    // Preset predeterminado de Expo
    presets: ['babel-preset-expo'],

    // Plugins personalizados
    plugins: [
      // Elimina todos los console.log en producción
      process.env.NODE_ENV === 'production' && 'transform-remove-console',

      // Otros plugins comunes (puedes descomentar si los necesitas en el futuro)
      // 'react-native-reanimated/plugin', // Necesario si usas reanimated
    ].filter(Boolean), // Esto asegura que los plugins falsos (como el de producción cuando no es el caso) se eliminen
  };
};