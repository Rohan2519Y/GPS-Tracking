var initialState = {
    product: {},
    company:{}
}
export default function RootReducer(state = initialState, action) {
    switch (action.type) {
        case "ADD_PRODUCT":
            state.product[action.payload[0]] = action.payload[1]
            console.log(state)
            return { product: state.product }
        case "DELETE_PRODUCT":
            delete state.product[action.payload[0]]
            console.log(state)
            return { product: state.product }

        case "ADD_COMPANY":
            state.company[action.payload[0]] = action.payload[1]
            console.log(state)
            return { company: state.company }
        case "DELETE_COMPANY":
            delete state.company[action.payload[0]]
            console.log(state)
            return { company: state.company }
        default:
            return state
}
}