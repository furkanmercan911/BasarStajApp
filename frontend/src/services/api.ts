import axios from "axios";

const API_BASE_URL = "http://localhost:7109/api";

const api = axios.create({
    baseURL: API_BASE_URL,
});


export const getById = async (id: number) => {
    const response = await api.get(`/objects/${id}`);
    return response.data;
};

export const getAll = async () => {
    const response = await api.get("/objects");
    return response.data;
};

export const addObject = async (object: any) => {
    const response = await api.post("/objects", object);
    return response.data;
};

export const addRange = async (objects: any[]) => {
    const response = await api.post("/objects/addrange", objects);
    return response.data;
};

export const updateObject = async (id: number, object: any) => {
    const response = await api.put(`/objects/${id}`, object);
    return response.data;
};

export const deleteObject = async (id: number) => {
    const response = await api.delete(`/objects/${id}`);
    return response.data;
};
