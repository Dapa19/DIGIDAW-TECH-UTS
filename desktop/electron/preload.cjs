const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('digidawDesktop', {
  request: (request) => ipcRenderer.invoke('api:request', request),
  uploadProductImage: (image) => ipcRenderer.invoke('api:upload-product-image', image),
  getApiBaseUrl: () => ipcRenderer.invoke('api:base-url')
});
