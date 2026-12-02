// React Native Web no implementa Alert.alert. Estos son los diálogos de la app:
// avisos con un botón y confirmaciones con una acción además de Cancelar.
export const Alert = {
  alert(title, message, buttons = []) {
    const text = [title, message].filter(Boolean).join('\n\n');
    const cancel = buttons.find(button => button.style === 'cancel');
    const action = buttons.find(button => button !== cancel);
    if (cancel && action) {
      const selected = window.confirm(text) ? action : cancel;
      return selected.onPress?.();
    }
    window.alert(text);
    return (action ?? cancel)?.onPress?.();
  },
};
