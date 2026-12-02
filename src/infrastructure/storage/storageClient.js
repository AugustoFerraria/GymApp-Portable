import AsyncStorage from '@react-native-async-storage/async-storage';


const storageClient = {
  getItem(key) {
    return AsyncStorage.getItem(key);
  },
  setItem(key, value) {
    return AsyncStorage.setItem(key, value);
  },
  multiSet(entries) {
    return AsyncStorage.multiSet(entries);
  },
};

export default storageClient;
