import { useState } from "react";
import { Button, Grid, TextField } from "@mui/material"
import { useDispatch, useSelector } from "react-redux";
import MaterialTable from "@material-table/core";
import { useNavigate } from "react-router";
import { Dialog, DialogContent, DialogActions, DialogTitle } from "@mui/material";
import Swal from "sweetalert2";
export default function DisplayAll() {
    const navigate = useNavigate()
    const [open, setOpen] = useState(false)
    const [dialogState, setDialogState] = useState('')
    const [productId, setProductId] = useState('')
    const [productName, setProductName] = useState('')
    const [productRate, setProductRate] = useState('')
    const [productPicture, setProductPicture] = useState('')
    var dispatch = useDispatch()
    var products = useSelector((state) => state.product)
    var productList = Object.values(products)

    const showProductDialog = () => {
        return (
            <Dialog open={open}>
                <DialogTitle>Update Product</DialogTitle>
                <DialogContent>
                    {dialogState === 'data' ? showProductForm() : pictureForm()}
                </DialogContent>
                <DialogActions>
                    <Button onClick={handleCloseDialog}>Close</Button>
                </DialogActions>
            </Dialog>
        )
    }
    const handleOpenDialog = (rowData, state) => {
        setDialogState(state)
        setProductId(rowData.productId)
        setProductName(rowData.productName)
        setProductRate(rowData.productRate)
        setProductPicture(rowData.productPicture)
        setOpen(true)
    }
    const handleCloseDialog = () => {
        setOpen(false)
    }
    const handleSubmit = () => {
        Swal.fire({
            icon: 'success',
            title: 'Product Added',
            text: 'Your product was successfully updated!',
            toast: 'true'
        });
        var body = { productId, productName, productRate }
        dispatch({ type: 'ADD_PRODUCT', payload: [productId, body] })
    }
    const handlePictureSubmit = () => {
        Swal.fire({
            icon: 'success',
            title: 'Product Updated',
            text: 'Your Product Image was successfully updated!',
            toast: true
        });
        var body = { productId, productName, productRate, productPicture };
        dispatch({ type: 'ADD_PRODUCT', payload: [productId, body] });
    }
    const handleDelete = () => {
        Swal.fire({
            icon: 'success',
            title: 'Product Deleted',
            text: 'Your product was successfully deleted!',
            toast: 'true'
        });
        dispatch({ type: 'DELETE_PRODUCT', payload: [productId] })
    }
    const showProductForm = () => {
        return (
            <Grid container spacing={2}>
                <Grid size={12} >
                    <TextField fullWidth value={productId} onChange={(e) => setProductId(e.target.value)} label="Product Id" variant="outlined">Product Id</TextField>
                </Grid>
                <Grid size={12} >
                    <TextField fullWidth value={productName} onChange={(e) => setProductName(e.target.value)} label="Product Name" variant="outlined">Product Name</TextField>
                </Grid>
                <Grid size={12}>
                    <TextField fullWidth value={productRate} onChange={(e) => setProductRate(e.target.value)} label="Product Rate" variant="outlined">Product Rate</TextField>
                </Grid>
                <Grid size={6}>
                    <Button fullWidth onClick={handleSubmit} variant="outlined">Save</Button>
                </Grid>
                <Grid size={6}>
                    <Button fullWidth onClick={handleDelete} variant="outlined">Delete</Button>
                </Grid>
            </Grid>
        )
    }
    const pictureForm = () => {
        return (
            <div style={{ height: 'auto', width: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Grid container spacing={2}>
                    <Grid size={4} >
                        <img src={productPicture} width={60} />
                    </Grid>
                    <Grid size={8}  >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 60, flexDirection: 'column' }}>
                            <Button fullWidth component="label" variant="outlined">
                                Upload Image
                                <input onChange={(e) => setProductPicture(URL.createObjectURL(e.target.files[0]))} type="file" accept="image/*" hidden multiple />
                            </Button>
                        </div>
                    </Grid>
                    <Grid size={12}>
                        <Button fullWidth onClick={handlePictureSubmit} variant="outlined">Save</Button>
                    </Grid>
                </Grid>
            </div>
        )
    }
    function showProducts() {
        return (
            <MaterialTable
                title="List of Products"
                columns={[
                    { title: 'ID', field: 'productId' },
                    { title: 'Name', field: 'productName' },
                    { title: 'Rate', field: 'productRate' },
                    { title: 'Picture', render: (rowData) => <div style={{ cursor: 'pointer' }} onClick={() => handleOpenDialog(rowData, 'productPicture')}><img width={30} src={`${rowData.productPicture}`} /></div> }
                ]}
                data={productList}
                actions={[
                    {
                        icon: 'edit',
                        tooltip: 'Edit User',
                        onClick: (event, rowData) => handleOpenDialog(rowData, 'data')
                    },
                    {
                        icon: 'add',
                        tooltip: 'Add Products',
                        isFreeAction: true,
                        onClick: (event) => navigate("/productinterface")
                    }
                ]}
            />
        )
    }
    return (
        <div style={{ width: '100vw', height: '100vh', alignItems: 'center', justifyContent: 'center', display: 'flex' }}>
            <div style={{ width: '40vw', height: 'auto', alignItems: 'center', justifyContent: 'center', display: 'flex', padding: 10, background: '#bdc3c7' }}>
                {showProducts()}
            </div>
            {showProductDialog()}
        </div>
    )
}