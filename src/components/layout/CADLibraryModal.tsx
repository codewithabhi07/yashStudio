'use client';

import React, { useState } from 'react';
import { useCADStore } from '@/store/useCADStore';
import {
  Armchair,
  Bed,
  Utensils,
  Bath,
  Briefcase,
  Layers,
  Sparkles,
  X,
  Plus,
  Home,
  Tv,
  Lamp,
  Waves,
  Search,
  DoorOpen,
  AppWindow,
} from 'lucide-react';

export interface FurnitureItem {
  id: string;
  category: 'home' | 'living' | 'bedroom' | 'dining' | 'bath' | 'office' | 'mep' | 'doors';
  modelType: string;
  label: string;
  width: number;
  depth: number;
  height: number;
  iconType: string;
}

export const CATALOG_ITEMS: FurnitureItem[] = [
  // ==================== DOORS & WINDOWS ====================
  { id: 'f_door_single', category: 'doors', modelType: 'door-single', label: 'Single Swing Interior Door (900mm)', width: 900, depth: 150, height: 2100, iconType: 'door' },
  { id: 'f_door_double', category: 'doors', modelType: 'door-double', label: 'Double French Swing Door (1600mm)', width: 1600, depth: 150, height: 2100, iconType: 'door' },
  { id: 'f_door_main', category: 'doors', modelType: 'door-main', label: 'Main Grand Entrance Door (1200mm)', width: 1200, depth: 200, height: 2400, iconType: 'door' },
  { id: 'f_door_sliding', category: 'doors', modelType: 'door-sliding', label: 'Sliding Glass Pocket Door (1200mm)', width: 1200, depth: 150, height: 2100, iconType: 'door' },
  { id: 'f_door_patio', category: 'doors', modelType: 'door-patio', label: 'Sliding Patio Glass Door (2400mm)', width: 2400, depth: 150, height: 2100, iconType: 'door' },
  { id: 'f_door_garage', category: 'doors', modelType: 'door-garage', label: 'Rolling Garage Shutter Door (3000mm)', width: 3000, depth: 200, height: 2400, iconType: 'door' },
  { id: 'f_win_casement', category: 'doors', modelType: 'win-casement', label: 'Double Casement Window (1400mm)', width: 1400, depth: 150, height: 1200, iconType: 'window' },
  { id: 'f_win_sliding', category: 'doors', modelType: 'win-sliding', label: 'Sliding Picture Window (2000mm)', width: 2000, depth: 150, height: 1400, iconType: 'window' },
  { id: 'f_win_bath', category: 'doors', modelType: 'win-bath', label: 'Ventilation Window (600mm)', width: 600, depth: 150, height: 600, iconType: 'window' },

  // ==================== BEDROOM ====================
  { id: 'f_bed_king', category: 'bedroom', modelType: 'bed-king', label: 'King Bed (1.9m × 2.1m)', width: 1900, depth: 2100, height: 1100, iconType: 'bed' },
  { id: 'f_bed_queen', category: 'bedroom', modelType: 'bed-queen', label: 'Queen Bed (1.6m × 2.0m)', width: 1600, depth: 2000, height: 1000, iconType: 'bed' },
  { id: 'f_bed_single', category: 'bedroom', modelType: 'bed-single', label: 'Single Bed (1.0m × 1.9m)', width: 1000, depth: 1900, height: 900, iconType: 'bed' },
  { id: 'f_bed_bunk', category: 'bedroom', modelType: 'bed-bunk', label: 'Bunk Bed (Twin Stack)', width: 1100, depth: 2000, height: 1750, iconType: 'bed' },
  { id: 'f_nightstand', category: 'bedroom', modelType: 'nightstand', label: 'Bedside Nightstand Table', width: 500, depth: 450, height: 550, iconType: 'cabinet' },
  { id: 'f_wardrobe', category: 'bedroom', modelType: 'wardrobe', label: '3-Door Wardrobe Closet', width: 1800, depth: 600, height: 2200, iconType: 'wardrobe' },
  { id: 'f_dressing_table', category: 'bedroom', modelType: 'dressing-table', label: 'Dressing Table & Mirror', width: 1200, depth: 500, height: 1600, iconType: 'desk' },

  // ==================== LIVING ROOM ====================
  { id: 'f_sofa_3', category: 'living', modelType: 'sofa-3', label: '3-Seat Designer Sofa', width: 2200, depth: 900, height: 850, iconType: 'sofa' },
  { id: 'f_sofa_2', category: 'living', modelType: 'sofa-2', label: '2-Seat Loveseat Sofa', width: 1600, depth: 850, height: 850, iconType: 'sofa' },
  { id: 'f_sofa_l', category: 'living', modelType: 'sofa-l', label: 'L-Shaped Sectional Corner Sofa', width: 2800, depth: 1800, height: 850, iconType: 'sofa' },
  { id: 'f_armchair', category: 'living', modelType: 'armchair', label: 'Lounge Armchair Single', width: 850, depth: 850, height: 800, iconType: 'armchair' },
  { id: 'f_coffee_table', category: 'living', modelType: 'coffee-table', label: 'Central Coffee Table', width: 1200, depth: 600, height: 450, iconType: 'table' },
  { id: 'f_tv_unit', category: 'living', modelType: 'tv-unit', label: 'Entertainment TV Media Console', width: 1800, depth: 450, height: 500, iconType: 'tv' },
  { id: 'f_bookshelf', category: 'living', modelType: 'bookshelf', label: 'Living Room Bookshelf', width: 1400, depth: 400, height: 2000, iconType: 'cabinet' },
  { id: 'f_lamp', category: 'living', modelType: 'lamp', label: 'Floor Standing Lamp', width: 450, depth: 450, height: 1600, iconType: 'lamp' },

  // ==================== KITCHEN & DINING ====================
  { id: 'f_dining_6', category: 'dining', modelType: 'dining-6', label: '6-Seat Family Dining Table', width: 1800, depth: 900, height: 750, iconType: 'table' },
  { id: 'f_dining_4', category: 'dining', modelType: 'dining-4', label: '4-Seat Dining Table & Chairs', width: 1200, depth: 800, height: 750, iconType: 'table' },
  { id: 'f_dining_round', category: 'dining', modelType: 'dining-round', label: '4-Seat Round Dining Table', width: 1100, depth: 1100, height: 750, iconType: 'table' },
  { id: 'f_kitchen_island', category: 'dining', modelType: 'kitchen-island', label: 'Kitchen Island Breakfast Bar', width: 2200, depth: 900, height: 900, iconType: 'counter' },
  { id: 'f_stove', category: 'dining', modelType: 'stove', label: '4-Burner Cooking Range & Stove', width: 750, depth: 600, height: 850, iconType: 'appliance' },
  { id: 'f_sink_double', category: 'dining', modelType: 'sink-double', label: 'Kitchen Double Sink & Tap', width: 900, depth: 550, height: 850, iconType: 'sink' },
  { id: 'f_refrigerator', category: 'dining', modelType: 'fridge', label: 'Double Door Refrigerator', width: 900, depth: 750, height: 1800, iconType: 'appliance' },
  { id: 'f_microwave_cabinet', category: 'dining', modelType: 'microwave', label: 'Microwave Oven Tower Unit', width: 600, depth: 600, height: 1600, iconType: 'cabinet' },

  // ==================== BATHROOM & PLUMBING ====================
  { id: 'f_toilet', category: 'bath', modelType: 'toilet', label: 'Ceramic Water Closet (Toilet WC)', width: 450, depth: 700, height: 800, iconType: 'toilet' },
  { id: 'f_vanity', category: 'bath', modelType: 'vanity', label: 'Wash Basin Vanity Sink & Tap', width: 1000, depth: 500, height: 850, iconType: 'sink' },
  { id: 'f_bathtub', category: 'bath', modelType: 'bathtub', label: 'Freestanding Bathtub & Faucet', width: 1700, depth: 800, height: 600, iconType: 'bath' },
  { id: 'f_shower', category: 'bath', modelType: 'shower', label: 'Glass Shower Enclosure & Head', width: 1000, depth: 1000, height: 2000, iconType: 'shower' },
  { id: 'f_jacuzzi', category: 'bath', modelType: 'jacuzzi', label: 'Corner Hydrotherapy Jacuzzi', width: 1500, depth: 1500, height: 650, iconType: 'bath' },
  { id: 'f_towel_rack', category: 'bath', modelType: 'towel-rack', label: 'Heated Towel Rack Bar', width: 600, depth: 150, height: 900, iconType: 'cabinet' },

  // ==================== HOME OFFICE & UTILITY ====================
  { id: 'f_desk_exec', category: 'office', modelType: 'desk-exec', label: 'Executive Study Workstation Desk', width: 1600, depth: 800, height: 750, iconType: 'desk' },
  { id: 'f_study_desk', category: 'office', modelType: 'study-desk', label: 'Compact Home Study Desk', width: 1200, depth: 600, height: 750, iconType: 'desk' },
  { id: 'f_task_chair', category: 'office', modelType: 'chair', label: 'Ergonomic Task Swivel Chair', width: 600, depth: 600, height: 950, iconType: 'chair' },
  { id: 'f_conf_table', category: 'office', modelType: 'conf-table', label: 'Boardroom Conference Table (10P)', width: 3200, depth: 1200, height: 750, iconType: 'table' },
  { id: 'f_washing_machine', category: 'office', modelType: 'washer', label: 'Front-Load Washing Machine', width: 600, depth: 650, height: 850, iconType: 'appliance' },
  { id: 'f_water_heater', category: 'office', modelType: 'geyser', label: 'Water Heater Boiler (Geyser)', width: 450, depth: 450, height: 750, iconType: 'appliance' },

  // ==================== DECOR, MEP & VEHICLES ====================
  { id: 'f_plant', category: 'mep', modelType: 'plant', label: 'Indoor Potted Ficus Plant', width: 600, depth: 600, height: 1200, iconType: 'plant' },
  { id: 'f_stairs', category: 'mep', modelType: 'stairs', label: 'Straight Architectural Staircase', width: 3000, depth: 1000, height: 3000, iconType: 'stairs' },
  { id: 'f_col_round', category: 'mep', modelType: 'col-round', label: 'Round Concrete Pillar Column', width: 450, depth: 450, height: 3000, iconType: 'pillar' },
  { id: 'f_col_square', category: 'mep', modelType: 'col-square', label: 'Square Structural Pillar', width: 400, depth: 400, height: 3000, iconType: 'pillar' },
  { id: 'f_car_sedan', category: 'mep', modelType: 'car', label: 'Family Sedan Car Vehicle', width: 4800, depth: 1900, height: 1450, iconType: 'car' },
];

export const CADLibraryModal: React.FC = () => {
  const { libraryModalOpen, setModalOpen, setActiveTool, setFurnitureToPlace, addLog } = useCADStore();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  if (!libraryModalOpen) return null;

  const categories = [
    { id: 'all', label: 'All Items', icon: Home, count: CATALOG_ITEMS.length },
    { id: 'doors', label: 'Doors & Windows', icon: DoorOpen, count: CATALOG_ITEMS.filter((i) => i.category === 'doors').length },
    { id: 'bedroom', label: 'Bedroom & Beds', icon: Bed, count: CATALOG_ITEMS.filter((i) => i.category === 'bedroom').length },
    { id: 'living', label: 'Living & Sofas', icon: Armchair, count: CATALOG_ITEMS.filter((i) => i.category === 'living').length },
    { id: 'dining', label: 'Kitchen & Dining', icon: Utensils, count: CATALOG_ITEMS.filter((i) => i.category === 'dining').length },
    { id: 'bath', label: 'Bathroom & Taps', icon: Bath, count: CATALOG_ITEMS.filter((i) => i.category === 'bath').length },
    { id: 'office', label: 'Office & Chairs', icon: Briefcase, count: CATALOG_ITEMS.filter((i) => i.category === 'office').length },
    { id: 'mep', label: 'MEP & Decor', icon: Sparkles, count: CATALOG_ITEMS.filter((i) => i.category === 'mep').length },
  ];

  const filtered = CATALOG_ITEMS.filter((item) => {
    const matchCat = selectedCategory === 'all' || item.category === selectedCategory;
    const matchSearch =
      item.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.modelType.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchSearch;
  });

  const handleSelectToPlace = (item: FurnitureItem) => {
    setFurnitureToPlace({
      category: item.category,
      modelType: item.modelType,
      width: item.width,
      depth: item.depth,
      height: item.height,
      label: item.label,
      iconType: item.iconType,
    });
    setActiveTool('furniture');
    setModalOpen('library', false);
    addLog(`Ready to place ${item.label}. Click anywhere on the drawing canvas.`, 'info');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm select-none">
      <div className="flex w-full max-w-4xl flex-col rounded-xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl overflow-hidden max-h-[88vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950/70 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Home className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="font-bold text-sm">Home & Architectural Fixtures Library (2D & 3D)</h2>
              <p className="text-[11px] text-slate-400">
                Choose beds, sofas, taps, chairs, bathtubs, kitchen counters and place directly into your plan
              </p>
            </div>
          </div>
          <button
            onClick={() => setModalOpen('library', false)}
            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search & Category Filter */}
        <div className="flex flex-col gap-3 border-b border-slate-800 bg-slate-950/40 p-4">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search beds, sofas, taps, chairs, bathtubs, tables..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-800/90 pl-9 pr-4 py-2 text-xs text-slate-100 placeholder-slate-400 outline-none focus:border-cyan-500"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {categories.map((cat) => {
              const Icon = cat.icon;
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs whitespace-nowrap transition ${
                    isSelected
                      ? 'bg-amber-600/30 text-amber-300 font-semibold border border-amber-500/50'
                      : 'bg-slate-800/80 text-slate-400 hover:bg-slate-700 hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{cat.label}</span>
                  <span className="ml-1 rounded-full bg-slate-900 px-1.5 py-0.2 text-[10px] text-slate-400">
                    {cat.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Items Grid */}
        <div className="flex-1 overflow-y-auto p-4 max-h-[500px]">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {filtered.map((item) => (
              <div
                key={item.id}
                onClick={() => handleSelectToPlace(item)}
                className="group relative flex flex-col justify-between rounded-lg border border-slate-800 bg-slate-950/60 p-3.5 hover:border-amber-500/80 hover:bg-slate-800/40 transition cursor-pointer"
              >
                <div>
                  <div className="flex items-start justify-between">
                    <span className="font-semibold text-xs text-slate-200 group-hover:text-amber-300">
                      {item.label}
                    </span>
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] font-mono text-cyan-400 uppercase">
                      2D + 3D
                    </span>
                  </div>

                  <div className="mt-2 text-[11px] font-mono text-slate-400">
                    <div>
                      {item.width} × {item.depth} mm
                    </div>
                    <div className="text-[10px] text-slate-500">Height: {item.height} mm</div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-slate-800/60 pt-2">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                    {item.category}
                  </span>
                  <button className="flex items-center gap-1 rounded bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-300 group-hover:bg-amber-500 group-hover:text-slate-950 transition">
                    <Plus className="h-3 w-3" />
                    Place on Canvas
                  </button>
                </div>
              </div>
            ))}
          </div>

          {filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400">
              <p className="text-sm">No furniture or fixture items match your search.</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-slate-800 bg-slate-950/80 px-5 py-3 text-xs text-slate-400">
          <span>Click any fixture to place it onto the 2D CAD canvas. It will instantly render in 3D too!</span>
          <button
            onClick={() => setModalOpen('library', false)}
            className="rounded-md bg-slate-800 px-4 py-1.5 font-medium text-slate-300 hover:bg-slate-700"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
