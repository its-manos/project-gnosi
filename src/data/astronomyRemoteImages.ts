// Verified download endpoints for Astronomy. Keep catalogue URLs as the keys
// so credits, archived content and Metro lookups use their original identities.
export const astronomyRemoteImageUrls: Readonly<Partial<Record<string, string>>> = {
  "https://commons.wikimedia.org/wiki/Special:FilePath/Hubble%20ultra%20deep%20field.jpg?width=1200":
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/2/2f/Hubble_ultra_deep_field.jpg/960px-Hubble_ultra_deep_field.jpg",
  "https://assets.science.nasa.gov/dynamicimage/assets/science/psd/solar/2023/09/l/lro_nearside.jpg?fit=clip&h=1200&w=1200":
    "https://assets.science.nasa.gov/dynamicimage/assets/science/psd/solar/2023/09/l/lro_nearside.jpg?fit=clip&h=1200&w=1200",
  "https://assets.science.nasa.gov/dynamicimage/assets/science/esd/eo/images/imagerecords/6000/6419/ISS012-E-21351_lrg.jpg?fit=clip&h=900&w=1200":
    "https://assets.science.nasa.gov/dynamicimage/assets/science/esd/eo/images/imagerecords/6000/6419/ISS012-E-21351_lrg.jpg?fit=clip&h=900&w=1200",
  ...Object.fromEntries([
    "https://assets.science.nasa.gov/content/dam/science/psd/earths-moon/lunar-science/tide-generating-force.gif",
    "https://zenodo.org/api/records/10278493/files/First%20place%20winner%20in%20the%202023%20IAU%20OAE%20Astrophotography%20Contest%2C%20category%20Still%20images%20of%20phases%20of%20Venus%3A%20Phases%20of%20Venus%2C%20by%20Stephane%20Gonzales.jpg/content",
    "https://assets.science.nasa.gov/content/dam/science/esd/climate/2023/12/August-2013_1920x1200.jpg",
    "https://thumb.wikimedia.org/wikipedia/commons/thumb/f/f1/Circular_motion_velocity_and_acceleration2.svg/960px-Circular_motion_velocity_and_acceleration2.svg.png",
  ].map(url => [url, url])),
};
