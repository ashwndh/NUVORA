import {
  createCategoryService,
  getCategoriesService,
  getCategoryByIdService,
  updateCategoryService,
  toggleCategoryStatusService,
} from '../services/categoryService.js';


//Create a new Category
export const createCategory=async(req,res)=>{
    try{
               const {name,description,offerPercentage}=req.body;
        const category=await createCategoryService({name,description,offerPercentage});

        res.status(201).json({
            success:true,
            message:'category created successfully',
            category,
        });


    }catch(error){
        res.status(400).json({
            success:false,
            message:error.message || 'failed to create category',
        })
    }
};

//Get all categories with search, pagination & descending sort
export const getAllCategories=async(req,res)=>{
    try{
        const {page,limit,search}=req.query;
        const result=await getCategoriesService({page,limit,search});

        res.status(200).json({
            success:true,
            ...result,
        });
    }catch(error){
        res.status(500).json({
            success:false,
            message:error.message||'failed to fetch categories'
        })
    }
}

//Get single category by ID
export const getCategoryById=async(req,res)=>{
    try{
        const category=await getCategoryByIdService(req.params.id);

        res.status(200).json({
            success:true,
            category,

        });

    }catch(error){
        res.status(404).json({
            success:false,
            message:error.message||'category not found'
        })
    }
}

//update category
export const updateCategory=async(req,res)=>{
    try{
            const {name,description,offerPercentage}=req.body;
        const category=await updateCategoryService(req.params.id,{name,description,offerPercentage});

        res.status(200).json({
            success:true,
            message:'Category updated successfully',
            category,
        })
    }catch(error){
        res.status(400).json({
            success:false,
            message:error.message||'Failed to update category',

        })
    }
};


//toggle category status/soft delete
export const toggleCategoryStatus=async (req,res)=>{
    try{
        const result=await toggleCategoryStatusService(req.params.id);

        res.status(200).json({
            success:true,
            message:`category ${result.status.toLowerCase()} successfully`,
            ...result,
        })
    }catch(error){
        res.status(400).json({
            success:false,
            message:error.message||'failed to toggle category status',
            
        })
    }
}