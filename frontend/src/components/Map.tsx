import React, { useEffect, useRef, useState, useCallback } from 'react';
import Map from 'ol/Map';
import View from 'ol/View';
import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import OSM from 'ol/source/OSM';
import { fromLonLat } from 'ol/proj';
import { Point, LineString, Polygon } from 'ol/geom';
import { FeatureLike } from 'ol/Feature';
import { Style, Circle, Stroke, Fill } from 'ol/style';
import { Select, Draw, Modify, Translate } from 'ol/interaction';
import { WKT } from 'ol/format';
import axios from 'axios';
import { getAll, addObject as apiAddObject, updateObject as apiUpdateObject, deleteObject as apiDeleteObject } from '../services/api';
import './Map.css';

axios.defaults.timeout = 10000;

interface MapComponentProps {
  center?: [number, number];
  zoom?: number;
}

interface ObjectEntity {
  Id: number;
  Name: string;
  Wkt: string;
  geometry?: any;
}

const MapComponent: React.FC<MapComponentProps> = ({ 
  center = [35.0, 39.0], 
  zoom = 5.5
}) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<Map | null>(null);
  const vectorSource = useRef<VectorSource>(new VectorSource());
  const currentHoveredObject = useRef<ObjectEntity | null>(null);
  const currentPopupPosition = useRef<{ x: number; y: number } | null>(null);
  const currentObjectName = useRef<string>('');
  const [objects, setObjects] = useState<ObjectEntity[]>([]);
  const [selectedObject, setSelectedObject] = useState<ObjectEntity | null>(null);
  const [drawingMode, setDrawingMode] = useState<string>('');
  const [newObjectName, setNewObjectName] = useState<string>('');
  const [hoveredObject, setHoveredObject] = useState<ObjectEntity | null>(null);
  const [popupPosition, setPopupPosition] = useState<{ x: number; y: number } | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filteredObjects, setFilteredObjects] = useState<ObjectEntity[]>([]);
  const [isSidebarVisible, setIsSidebarVisible] = useState<boolean>(false);
  const [isEditingName, setIsEditingName] = useState<boolean>(false);
  const [editingName, setEditingName] = useState<string>('');
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const itemsPerPage = 10;

  const handleObjectNameChange = (value: string) => {
    setNewObjectName(value);
    currentObjectName.current = value;
  };

  const filterAndPaginateObjects = useCallback((objects: ObjectEntity[], search: string, page: number) => {
    let filtered = objects;
    
    if (search.trim()) {
      filtered = objects.filter(obj => 
        obj.Name.toLowerCase().includes(search.toLowerCase()) ||
        obj.Id.toString().includes(search)
      );
    }
    
    setFilteredObjects(filtered);
    
    if (page !== currentPage) {
      setCurrentPage(1);
    }
  }, [currentPage]);

  const zoomToObject = useCallback((obj: ObjectEntity) => {
    if (!mapInstance.current) return;
    
    try {
      const wkt = new WKT();
      const feature = wkt.readFeature(obj.Wkt);
      const geometry = feature.getGeometry();
      
      if (geometry) {
        const extent = geometry.getExtent();
        mapInstance.current.getView().fit(extent, {
          duration: 1000,
          padding: [100, 100, 100, 100],
          maxZoom: 12
        });
      }
    } catch (error) {
      console.error('Zoom hatası:', error);
    }
  }, []);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleSearchChange = (search: string) => {
    setSearchTerm(search);
    filterAndPaginateObjects(objects, search, currentPage);
  };

  const startEditingName = (obj: ObjectEntity) => {
    setIsEditingName(true);
    setEditingName(obj.Name);
    setHoveredObject(obj);
  };

  const saveEditedName = async () => {
    if (hoveredObject && editingName.trim()) {
      try {
        await updateObject(hoveredObject.Id, hoveredObject.geometry, editingName.trim());
        setIsEditingName(false);
        setEditingName('');
        setHoveredObject(null);
        setPopupPosition(null);
      } catch (error) {
        console.error('İsim güncellenirken hata:', error);
      }
    }
  };

  const cancelEditingName = () => {
    setIsEditingName(false);
    setEditingName('');
    setHoveredObject(null);
    setPopupPosition(null);
  };

  const totalPages = Math.ceil(filteredObjects.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentObjects = filteredObjects.slice(startIndex, endIndex);

  const getGeometryType = (wkt: string): string => {
    try {
      const wktFormat = new WKT();
      const feature = wktFormat.readFeature(wkt);
      const geometry = feature.getGeometry();
      return geometry ? geometry.getType() : 'Unknown';
    } catch (error) {
      return 'Unknown';
    }
  };

  const createStyle = (feature: FeatureLike) => {
    const geometry = feature.getGeometry();
    if (geometry instanceof Point) {
      return new Style({
        image: new Circle({
          radius: 6,
          fill: new Fill({ color: 'red' }),
          stroke: new Stroke({ color: 'white', width: 2 })
        })
      });
    } else if (geometry instanceof LineString) {
      return new Style({
        stroke: new Stroke({ color: 'blue', width: 3 })
      });
    } else if (geometry instanceof Polygon) {
      return new Style({
        stroke: new Stroke({ color: 'green', width: 2 }),
        fill: new Fill({ color: 'rgba(0, 255, 0, 0.1)' })
      });
    }
    return new Style();
  };


  const displayObjectsOnMap = useCallback((objects: ObjectEntity[]) => {
    if (!vectorSource.current) return;
    
    vectorSource.current.clear();
    
    objects.forEach(obj => {
      try {
        const wkt = new WKT();
        let feature;
        
        feature = wkt.readFeature(obj.Wkt);
        
        feature.set('Id', obj.Id);
        feature.set('Name', obj.Name);
        feature.set('Wkt', obj.Wkt);
        
        // Debug: Feature property'lerinin set edilip edilmediğini kontrol et
        console.log('Feature property\'leri set edildi:', {
          Id: feature.get('Id'),
          Name: feature.get('Name'),
          Wkt: feature.get('Wkt'),
          allProperties: feature.getProperties()
        });
        
        const geometry = feature.getGeometry();
        if (geometry) {
          feature.setStyle(createStyle(feature));
          vectorSource.current.addFeature(feature);
          
          // VectorSource'a eklendikten sonra property'leri tekrar kontrol et
          console.log('VectorSource\'a eklendikten sonra property\'ler:', {
            Id: feature.get('Id'),
            Name: feature.get('Name'),
            Wkt: feature.get('Wkt')
          });
          
          console.log('Obje haritaya eklendi:', { 
            Id: obj.Id, 
            Name: obj.Name, 
            type: geometry.getType()
          });
        } else {
          console.warn('Feature geometry bulunamadı:', obj);
        }
      } catch (error) {
        console.error('Geometry parse hatası:', error, 'Obje:', obj);
      }
    });
  }, []);

  const fetchObjects = useCallback(async () => {
    try {
      console.log('API çağrısı yapılıyor...');
      const response = await getAll();
      console.log('API yanıtı detayı:', JSON.stringify(response, null, 2));
      console.log('Response Success:', response.Success);
      console.log('Response Data:', response.Data);
      
      if (response.Success) {
        setObjects(response.Data);
        if (mapInstance.current) {
          displayObjectsOnMap(response.Data);
          console.log(`${response.Data.length} obje haritaya yüklendi`);
        }
      } else {
        console.warn('API başarısız yanıt:', response);
        console.warn('Hata mesajı:', response.Message || 'Bilinmeyen hata');
      }
    } catch (error: any) {
      console.error('Objeler getirilemedi:', error);
      console.error('Hata detayı:', error.response?.data);
      console.error('Hata status:', error.response?.status);
      console.error('Tam hata objesi:', error);
    }
  }, [displayObjectsOnMap]);

  const addObject = async (geometry: any, name: string) => {
    try {
      const wkt = new WKT();
      const wktString = wkt.writeGeometry(geometry);
      
      console.log('Obje ekleniyor:', { name, wkt: wktString });
      
      const response = await apiAddObject({
        name: name,
        wkt: wktString
      });
      
      console.log('Obje ekleme yanıtı:', response);
      
      if (response.Success) {
        console.log('Obje başarıyla eklendi, liste yenileniyor...');
        await fetchObjects();
        setDrawingMode('');
        setNewObjectName('');
      } else {
        console.error('Obje ekleme başarısız:', response);
      }
    } catch (error: any) {
      console.error('Obje eklenemedi:', error);
      console.error('Hata detayı:', error.response?.data);
      console.error('Hata status:', error.response?.status);
    }
  };

  const updateObject = async (id: number, geometry: any, name: string) => {
    try {
      const wkt = new WKT();
      const wktString = wkt.writeGeometry(geometry);
      
      const response = await apiUpdateObject(id, {
        name: name,
        wkt: wktString
      });
      
      if (response.Success) {
        await fetchObjects();
        setSelectedObject(null);
      }
    } catch (error) {
      console.error('Obje güncellenemedi:', error);
    }
  };

  const deleteObject = async (id: number) => {
    try {
      console.log('Obje siliniyor, ID:', id);
      const response = await apiDeleteObject(id);
      console.log('Silme yanıtı:', response);
      
      if (response.Success) {
        console.log('Obje başarıyla silindi, liste yenileniyor...');
        await fetchObjects();
        setSelectedObject(null);
        setHoveredObject(null);
        setPopupPosition(null);
      } else {
        console.error('Obje silme başarısız:', response);
      }
    } catch (error: any) {
      console.error('Obje silinemedi:', error);
      console.error('Hata detayı:', error.response?.data);
      console.error('Hata status:', error.response?.status);
    }
  };

  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;
    
    const map = new Map({
      target: mapRef.current,
      layers: [
        new TileLayer({
          source: new OSM()
        }),
        new VectorLayer({
          source: vectorSource.current
        })
      ],
      view: new View({
        center: fromLonLat(center),
        zoom: zoom
      })
    });


    map.on('click', (event) => {
      const clickedFeatures = map.getFeaturesAtPixel(event.pixel);
      console.log('Tıklanan feature sayısı:', clickedFeatures.length);
      
      if (clickedFeatures.length > 0) {
        const allVectorFeatures = vectorSource.current.getFeatures();
        const vectorFeature = clickedFeatures.find(feature => 
          allVectorFeatures.some(vf => vf === feature)
        );
        
        console.log('VectorSource feature bulundu mu?', !!vectorFeature);
        
        if (vectorFeature) {
          const featureId = vectorFeature.get('Id');
          const featureName = vectorFeature.get('Name');
          const featureWkt = vectorFeature.get('Wkt');
          const clickedGeometry = vectorFeature.getGeometry();
          
          console.log('Feature properties:', {
            Id: featureId,
            Name: featureName,
            Wkt: featureWkt,
            allProperties: vectorFeature.getProperties()
          });
          
          if (featureId && featureName && featureWkt && clickedGeometry) {
            const objWithGeometry: ObjectEntity = {
              Id: featureId,
              Name: featureName,
              Wkt: featureWkt,
              geometry: clickedGeometry
            };
            
            setSelectedObject(objWithGeometry);
            setHoveredObject(objWithGeometry);
            
            const coordinate = event.coordinate;
            const pixel = map.getPixelFromCoordinate(coordinate);
            setPopupPosition({ x: pixel[0], y: pixel[1] });
          } else {
            console.warn('Feature property\'leri eksik:', { featureId, featureName, featureWkt });
          }
        } else {
          console.log('VectorSource feature bulunamadı, popup açılmıyor');
        }
      } else {
        setSelectedObject(null);
        setHoveredObject(null);
        setPopupPosition(null);
        setIsSidebarVisible(false);
      }
    });

    map.on('pointermove', (event) => {
      const features = map.getFeaturesAtPixel(event.pixel);
      if (features.length > 0) {
        map.getTargetElement().style.cursor = 'pointer';
      } else {
        map.getTargetElement().style.cursor = '';
      }
    });


    mapInstance.current = map;
    console.log('Harita başarıyla oluşturuldu');

    return () => {
      if (mapInstance.current) {
        mapInstance.current.setTarget(undefined);
        mapInstance.current = null;
      }
    };
  }, []);


  useEffect(() => {
    console.log('İlk yüklemede objeler getiriliyor...');
    fetchObjects();
  }, [fetchObjects]);

  useEffect(() => {
    if (objects.length > 0) {
      filterAndPaginateObjects(objects, searchTerm, currentPage);
    }
  }, [objects, filterAndPaginateObjects, searchTerm, currentPage]);

  useEffect(() => {
    if (isDragging) {
      const timer = setTimeout(() => {
        setIsDragging(false);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [isDragging]);

  useEffect(() => {
    if (!mapInstance.current) {
      console.log('Map instance bulunamadı, çizim modu güncellenemedi');
      return;
    }

    const map = mapInstance.current;
    console.log('Çizim modu değişti:', drawingMode);
    
    const existingDrawInteractions = map.getInteractions().getArray().filter(
      interaction => interaction instanceof Draw
    );
    console.log('Mevcut draw interaction sayısı:', existingDrawInteractions.length);
    existingDrawInteractions.forEach(interaction => map.removeInteraction(interaction));

    const existingModifyInteractions = map.getInteractions().getArray().filter(
      interaction => interaction instanceof Modify
    );
    existingModifyInteractions.forEach(interaction => map.removeInteraction(interaction));
    
    const existingTranslateInteractions = map.getInteractions().getArray().filter(
      interaction => interaction instanceof Translate
    );
    existingTranslateInteractions.forEach(interaction => map.removeInteraction(interaction));

    if (drawingMode && ['Point', 'LineString', 'Polygon'].includes(drawingMode)) {
      console.log('Yeni draw interaction oluşturuluyor:', drawingMode);
      const draw = new Draw({
        source: vectorSource.current,
        type: drawingMode as 'Point' | 'LineString' | 'Polygon'
      });

      draw.on('drawend', (event) => {
        console.log('Çizim tamamlandı:', event);
        const feature = event.feature;
        const objectName = currentObjectName.current;
        if (objectName.trim()) {
          console.log('Obje adı ile ekleniyor:', objectName);
          addObject(feature.getGeometry(), objectName);
        } else {
          console.log('İsim girilmedi, çizim iptal ediliyor');
          vectorSource.current.removeFeature(feature);
          return;
        }
      });

      draw.on('drawstart', () => {
        console.log(`${drawingMode} çizimi başladı`);
      });

      map.addInteraction(draw);
      console.log('Draw interaction haritaya eklendi');
    } else {
      console.log('Çizim modu kapalı veya geçersiz');
     
      const translate = new Translate();

      translate.on('translateend', async (event) => {
        const features = event.features.getArray();
        console.log('Translate tamamlandı, etkilenen feature sayısı:', features.length);
        
        for (const feature of features) {
          const featureId = feature.get('Id');
          const featureName = feature.get('Name');
          const newGeometry = feature.getGeometry();
          
          if (featureId && featureName && newGeometry) {
            try {
              console.log('Obje taşınıyor:', { 
                Id: featureId, 
                Name: featureName, 
                Type: newGeometry.getType() 
              });
              await updateObject(featureId, newGeometry, featureName);
              console.log('Obje başarıyla taşındı ve güncellendi');
            } catch (error) {
              console.error('Obje taşınırken hata:', error);
            }
          }
        }
      });

      translate.on('translatestart', (event) => {
        setIsDragging(true);
        console.log('Obje taşınmaya başladı');
      });

      map.addInteraction(translate);
      console.log('Translate interaction eklendi');

      const modify = new Modify({
        source: vectorSource.current
      });

      modify.on('modifyend', async (event) => {
        const features = event.features.getArray();
        console.log('Modify tamamlandı, etkilenen feature sayısı:', features.length);
        
        for (const feature of features) {
          const featureId = feature.get('Id');
          const featureName = feature.get('Name');
          const newGeometry = feature.getGeometry();
          
          if (featureId && featureName && newGeometry) {
            try {
              console.log('Obje şekli değiştiriliyor:', { 
                Id: featureId, 
                Name: featureName, 
                Type: newGeometry.getType() 
              });
              await updateObject(featureId, newGeometry, featureName);
              console.log('Obje şekli başarıyla değiştirildi ve güncellendi');
            } catch (error) {
              console.error('Obje şekli değiştirilirken hata:', error);
            }
          }
        }
      });

      modify.on('modifystart', (event) => {
        setIsDragging(true);
        console.log('Obje şekli değiştirilmeye başladı');
      });

      map.addInteraction(modify);
      console.log('Modify interaction eklendi');
    }
  }, [drawingMode]);


  return (
    <div className="map-container">
      <div className="top-toolbar">
        <div className="toolbar-section">
          <div className="toolbar-buttons">
            <button 
              onClick={() => {
                console.log('Point butonu tıklandı, mevcut mod:', drawingMode);
                setDrawingMode(drawingMode === 'Point' ? '' : 'Point');
              }}
              className={`toolbar-btn ${drawingMode === 'Point' ? 'active' : ''}`}
              title="Nokta Ekle"
            >
               Nokta Ekle
            </button>
            <button 
              onClick={() => {
                console.log('LineString butonu tıklandı, mevcut mod:', drawingMode);
                setDrawingMode(drawingMode === 'LineString' ? '' : 'LineString');
              }}
              className={`toolbar-btn ${drawingMode === 'LineString' ? 'active' : ''}`}
              title="Çizgi Ekle"
            >
               Çizgi Ekle
            </button>
            <button 
              onClick={() => {
                console.log('Polygon butonu tıklandı, mevcut mod:', drawingMode);
                setDrawingMode(drawingMode === 'Polygon' ? '' : 'Polygon');
              }}
              className={`toolbar-btn ${drawingMode === 'Polygon' ? 'active' : ''}`}
              title="Alan Ekle"
            >
               Alan Ekle
            </button>
          </div>
        </div>

        {drawingMode && (
          <div className="toolbar-section">
            <h3>Yeni Obje Oluştur</h3>
            <div className="input-group">
              <input
                type="text"
                placeholder="Obje adı girin..."
                value={newObjectName}
                onChange={(e) => handleObjectNameChange(e.target.value)}
                className="object-name-input"
                required
              />
              <button 
                onClick={() => {
                  setDrawingMode('');
                  setNewObjectName('');
                }} 
                className="toolbar-btn cancel-btn"
              >
                ❌ İptal
              </button>
            </div>
            <p className="help-text">Haritada {drawingMode === 'Point' ? 'bir noktaya' : drawingMode === 'LineString' ? 'çizgi çizmek için' : 'alan çizmek için'} tıklayın</p>
          </div>
        )}

        {selectedObject && (
          <div className="toolbar-section">
            <h3>Seçili Obje: {selectedObject.Name}</h3>
            <div className="input-group">
              <input
                type="text"
                value={selectedObject.Name}
                onChange={(e) => setSelectedObject({...selectedObject, Name: e.target.value})}
                className="object-name-input"
              />
              <button 
                onClick={() => updateObject(selectedObject.Id, selectedObject.geometry, selectedObject.Name)}
                className="toolbar-btn save-btn"
              >
                 Kaydet
              </button>
              <button 
                onClick={() => deleteObject(selectedObject.Id)} 
                className="toolbar-btn delete-btn"
              >
                Sil
              </button>
            </div>
            <p className="help-text">Objeyi taşımak için haritada sürükleyin</p>
          </div>
        )}

        <div className="toolbar-section">
          <p className="info-text">Toplam Obje: {objects.length}</p>
          <p className="info-text">Çizim Modu: {drawingMode || 'Kapalı'}</p>
          <p className="info-text"> Objeleri seçerek düzenleyebilir, sürükleyerek taşıyabilirsiniz</p>
        </div>
      </div>
      
      <div ref={mapRef} className="map" />
      
      {!isSidebarVisible && (
        <button 
          className="show-list-btn"
          onClick={() => setIsSidebarVisible(true)}
          title="Obje Listesini Göster"
        >
           Liste Göster
        </button>
      )}
      
      {isSidebarVisible && (
        <div className="objects-sidebar">
          <div className="sidebar-header">
            <div className="sidebar-title-container">
              <h3>Objeler</h3>
              <button 
                className="sidebar-close-btn"
                onClick={() => setIsSidebarVisible(false)}
                title="Listeyi Kapat"
              >
                ✕
              </button>
            </div>
            <div className="search-container">
            <input
              type="text"
              placeholder="İsme göre ara..."
              value={searchTerm}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="search-input"
            />
          </div>
          <div className="sidebar-info">
            <span>Toplam: {filteredObjects.length} / {objects.length}</span>
          </div>
        </div>
        
        <div className="objects-list">
          {currentObjects.map((obj) => (
            <div
              key={obj.Id}
              className="object-item"
              onClick={() => zoomToObject(obj)}
              title={`${obj.Name} - ${getGeometryType(obj.Wkt)}`}
            >
              <div className="object-info">
                <div className="object-id">ID: {obj.Id}</div>
                <div className="object-name">{obj.Name}</div>
                <div className="object-type">{getGeometryType(obj.Wkt)}</div>
              </div>
              <button className="zoom-btn" title="Haritada Göster">
                🔍
              </button>
            </div>
          ))}
          
          {currentObjects.length === 0 && (
            <div className="no-objects">
              {searchTerm ? 'Arama kriterlerine uygun obje bulunamadı' : 'Henüz obje eklenmemiş'}
            </div>
          )}
        </div>
        
        {totalPages > 1 && (
          <div className="pagination">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="page-btn"
            >
              ←
            </button>
            
            <span className="page-info">
              {currentPage} / {totalPages}
            </span>
            
            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === totalPages}
              className="page-btn"
            >
              →
            </button>
          </div>
        )}
        </div>
      )}
      
      {hoveredObject && popupPosition && (
        <div 
          className="object-popup"
          style={{
            position: 'absolute',
            left: popupPosition.x + 10,
            top: popupPosition.y - 10,
            zIndex: 1001
          }}
        >
          <div className="popup-content">
            <div className="popup-header">
              {isEditingName ? (
                <div className="edit-name-container">
                  <input
                    type="text"
                    value={editingName}
                    onChange={(e) => setEditingName(e.target.value)}
                    className="edit-name-input"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        saveEditedName();
                      } else if (e.key === 'Escape') {
                        cancelEditingName();
                      }
                    }}
                  />
                  <div className="edit-buttons">
                    <button 
                      className="edit-save-btn"
                      onClick={saveEditedName}
                      title="Kaydet"
                    >
                      ✓
                    </button>
                    <button 
                      className="edit-cancel-btn"
                      onClick={cancelEditingName}
                      title="İptal"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <h4 
                    className="editable-name"
                    onClick={() => startEditingName(hoveredObject)}
                    title="İsmi düzenlemek için tıklayın"
                  >
                    {hoveredObject.Name}
                  </h4>
                  <button 
                    className="popup-close-btn"
                    onClick={() => {
                      setHoveredObject(null);
                      setPopupPosition(null);
                    }}
                    title="Kapat"
                  >
                    ✕
                  </button>
                </>
              )}
            </div>
            <p><strong>ID:</strong> {hoveredObject.Id}</p>
            <p><strong>Tip:</strong> {hoveredObject.geometry?.getType()}</p>
            <p><strong>WKT:</strong> {new WKT().writeGeometry(hoveredObject.geometry)}</p>
            <div className="popup-actions">
              <button 
                className="action-btn edit-btn"
                onClick={() => startEditingName(hoveredObject)}
                title="İsmi Düzenle"
              >
                 Düzenle
              </button>
              <button 
                className="action-btn delete-btn"
                onClick={() => deleteObject(hoveredObject.Id)}
                title="Objeyi Sil"
              >
                 Sil
              </button>
            </div>
            {isDragging && (
              <p className="drag-info">
                <strong>💡 İpucu:</strong> Objeyi sürükleyerek taşıyabilirsiniz
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MapComponent;

